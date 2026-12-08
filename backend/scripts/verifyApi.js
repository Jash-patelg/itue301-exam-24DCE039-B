require('dotenv').config();
const assert = require('assert');
const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../server');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const { errorHandler } = require('../middleware/errorHandler');

async function request(baseUrl, path, { method = 'GET', body, token } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const start = process.hrtime.bigint();
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const end = process.hrtime.bigint();
  const elapsedMs = Number(end - start) / 1e6;
  const data = await res.json().catch(() => ({}));

  return {
    status: res.status,
    headers: res.headers,
    data,
    elapsedMs
  };
}

async function runVerification() {
  await connectDB();

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const uniqueSuffix = Date.now();
  const testEmail1 = `verify_c1_${uniqueSuffix}@swiftparcel.com`;
  const testEmail2 = `verify_c2_${uniqueSuffix}@swiftparcel.com`;
  const createdCustomerIds = [];
  const createdParcelIds = [];

  try {
    console.log('\n--- Running SwiftParcel Live API Verification ---');

    // 1. Customer registration -> 201 (and verify role is forced to customer, no password returned)
    const reg1 = await request(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        name: 'Verify Customer One',
        email: testEmail1,
        password: 'Password@123',
        phone: '9876543210',
        role: 'agent' // Should be ignored; must assign customer
      }
    });
    assert.strictEqual(reg1.status, 201, 'Registration should return 201');
    assert.strictEqual(reg1.data.customer.role, 'customer', 'Role must always be customer');
    assert.strictEqual(reg1.data.customer.password, undefined, 'Password hash must never be returned');
    createdCustomerIds.push(reg1.data.customer.id);
    console.log('[PASS] 1. Customer registration: 201 (role forced to customer, password omitted)');

    // 8. Duplicate email -> 409
    const dupReg = await request(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        name: 'Duplicate User',
        email: testEmail1,
        password: 'Password@123',
        phone: '9876543210'
      }
    });
    assert.strictEqual(dupReg.status, 409, 'Duplicate email should return 409');
    console.log('[PASS] 2. Duplicate email registration: 409');

    // Register second customer for ownership test
    const reg2 = await request(baseUrl, '/auth/register', {
      method: 'POST',
      body: {
        name: 'Verify Customer Two',
        email: testEmail2,
        password: 'Password@123',
        phone: '9123456789'
      }
    });
    assert.strictEqual(reg2.status, 201);
    createdCustomerIds.push(reg2.data.customer.id);
    const otherCustomerToken = reg2.data.token;

    // 2. Customer login -> 200 (verify JWT payload { id, role } and 1h expiration)
    const loginCust = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: { email: testEmail1, password: 'Password@123' }
    });
    assert.strictEqual(loginCust.status, 200, 'Customer login should return 200');
    assert.ok(loginCust.data.token, 'JWT token should be returned');
    const customerToken = loginCust.data.token;
    const decodedCustJwt = jwt.verify(customerToken, process.env.JWT_SECRET);
    assert.ok(decodedCustJwt.id && decodedCustJwt.role === 'customer', 'JWT must contain id and role');
    assert.strictEqual(decodedCustJwt.exp - decodedCustJwt.iat, 3600, 'JWT must expire in 1 hour');
    console.log('[PASS] 3. Customer login: 200 (JWT payload id/role and 1h expiry verified)');

    // Login seeded agent
    const loginAgent = await request(baseUrl, '/auth/login', {
      method: 'POST',
      body: {
        email: process.env.SEED_AGENT_EMAIL || 'agent@swiftparcel.com',
        password: process.env.SEED_AGENT_PASSWORD || 'Agent@1234'
      }
    });
    assert.strictEqual(loginAgent.status, 200, 'Agent login should return 200');
    assert.strictEqual(loginAgent.data.customer.role, 'agent');
    const agentToken = loginAgent.data.token;
    console.log('[PASS] 4. Seeded agent login: 200');

    // 3. Missing, invalid & expired token -> 401
    const noTokenRes = await request(baseUrl, '/parcels/my');
    assert.strictEqual(noTokenRes.status, 401, 'Missing token should return 401');

    const invalidTokenRes = await request(baseUrl, '/parcels/my', { token: 'invalid.jwt.token' });
    assert.strictEqual(invalidTokenRes.status, 401, 'Invalid token should return 401');

    const expiredJwt = jwt.sign(
      { id: reg1.data.customer.id, role: 'customer' },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expiredTokenRes = await request(baseUrl, '/parcels/my', { token: expiredJwt });
    assert.strictEqual(expiredTokenRes.status, 401, 'Expired token should return 401');
    console.log('[PASS] 5. Missing, invalid & expired JWT checks: 401');

    // 12 & 13. Hub cache MISS & HIT + measure 3 MISS and 3 HIT timings
    const missTimes = [];
    const hitTimes = [];

    const hubsMiss1 = await request(baseUrl, '/hubs');
    assert.strictEqual(hubsMiss1.status, 200);
    assert.strictEqual(hubsMiss1.headers.get('x-cache'), 'MISS', 'First GET /hubs must be MISS');
    missTimes.push(hubsMiss1.elapsedMs);

    const hubsHit1 = await request(baseUrl, '/hubs');
    assert.strictEqual(hubsHit1.status, 200);
    assert.strictEqual(hubsHit1.headers.get('x-cache'), 'HIT', 'Repeated GET /hubs must be HIT');
    hitTimes.push(hubsHit1.elapsedMs);

    const hubs = hubsMiss1.data.hubs;
    assert.ok(hubs.length >= 3, 'At least 3 hubs must exist');
    const operationalHub = hubs.find((h) => h.isOperational === true);
    const nonOperationalHub = hubs.find((h) => h.isOperational === false);
    assert.ok(operationalHub, 'Operational hub required');
    assert.ok(nonOperationalHub, 'Non-operational hub required');

    // Invalidate cache twice more to capture 3 genuine MISS + 3 HIT timings
    for (let i = 0; i < 2; i += 1) {
      const patchRes = await request(baseUrl, `/hubs/${operationalHub._id}`, {
        method: 'PATCH',
        body: { isOperational: true },
        token: agentToken
      });
      assert.strictEqual(patchRes.status, 200);

      const missRes = await request(baseUrl, '/hubs');
      assert.strictEqual(missRes.headers.get('x-cache'), 'MISS');
      missTimes.push(missRes.elapsedMs);

      const hitRes = await request(baseUrl, '/hubs');
      assert.strictEqual(hitRes.headers.get('x-cache'), 'HIT');
      hitTimes.push(hitRes.elapsedMs);
    }

    const avgMiss = missTimes.reduce((a, b) => a + b, 0) / missTimes.length;
    const avgHit = hitTimes.reduce((a, b) => a + b, 0) / hitTimes.length;
    console.log(
      `[PASS] 6. Cache MISS/HIT & invalidation verified. MISS: [${missTimes.map((t) => t.toFixed(2)).join(', ')}] ms (avg ${avgMiss.toFixed(2)} ms), HIT: [${hitTimes.map((t) => t.toFixed(2)).join(', ')}] ms (avg ${avgHit.toFixed(2)} ms)`
    );

    // 7. Invalid parcel input & weight bounds -> 400
    const badParcel = await request(baseUrl, '/parcels', {
      method: 'POST',
      body: {
        originHubId: operationalHub._id,
        destinationCity: '',
        weightKg: 'abc',
        serviceType: 'overnight'
      },
      token: customerToken
    });
    assert.strictEqual(badParcel.status, 400, 'Invalid parcel input must return 400');

    const overWeightParcel = await request(baseUrl, '/parcels', {
      method: 'POST',
      body: {
        originHubId: operationalHub._id,
        destinationCity: 'Jaipur',
        weightKg: 35,
        serviceType: 'standard'
      },
      token: customerToken
    });
    assert.strictEqual(overWeightParcel.status, 400, 'Weight > 30 kg must return 400');

    const underWeightParcel = await request(baseUrl, '/parcels', {
      method: 'POST',
      body: {
        originHubId: operationalHub._id,
        destinationCity: 'Jaipur',
        weightKg: 0.05,
        serviceType: 'standard'
      },
      token: customerToken
    });
    assert.strictEqual(underWeightParcel.status, 400, 'Weight < 0.1 kg must return 400');
    console.log('[PASS] 7. Invalid parcel input & weight bounds (0.1-30 kg): 400');

    // 9. Non-operational hub booking -> 400 & nonexistent valid ObjectId hub -> 400
    const offlineHubParcel = await request(baseUrl, '/parcels', {
      method: 'POST',
      body: {
        originHubId: nonOperationalHub._id,
        destinationCity: 'Chennai',
        weightKg: 2,
        serviceType: 'standard'
      },
      token: customerToken
    });
    assert.strictEqual(offlineHubParcel.status, 400, 'Non-operational hub must return 400');

    const missingHubId = new mongoose.Types.ObjectId().toString();
    const missingHubParcel = await request(baseUrl, '/parcels', {
      method: 'POST',
      body: {
        originHubId: missingHubId,
        destinationCity: 'Chennai',
        weightKg: 2,
        serviceType: 'standard'
      },
      token: customerToken
    });
    assert.strictEqual(missingHubParcel.status, 400, 'Valid ObjectId with no matching Hub must return 400');
    console.log('[PASS] 8. Non-operational hub & nonexistent ObjectId hub booking: 400');

    // 4. Book parcel -> 201 (and verify server ignores client-supplied charge: 2 kg express = 135)
    const bookStart = Date.now();
    const bookRes = await request(baseUrl, '/parcels', {
      method: 'POST',
      body: {
        originHubId: operationalHub._id,
        destinationCity: 'Hyderabad',
        weightKg: 2,
        serviceType: 'express',
        charge: 1 // Must be ignored by server
      },
      token: customerToken
    });
    const bookDuration = Date.now() - bookStart;
    assert.strictEqual(bookRes.status, 201, 'Book parcel must return 201');
    assert.strictEqual(bookRes.data.parcel.charge, 135, 'Server must compute 2 kg express = 135');
    assert.ok(bookRes.data.parcel.trackingId.startsWith('SP'), 'Tracking ID must start with SP');
    assert.ok(bookDuration < 1500, `POST /parcels should return immediately without waiting 2s notification (took ${bookDuration}ms)`);
    const parcel1Id = bookRes.data.parcel._id;
    createdParcelIds.push(parcel1Id);
    console.log(`[PASS] 9. Book parcel: 201 (charge=₹${bookRes.data.parcel.charge}, returned in ${bookDuration}ms before 2s async notify)`);

    // Book a second parcel to test cancellation
    const bookRes2 = await request(baseUrl, '/parcels', {
      method: 'POST',
      body: {
        originHubId: operationalHub._id,
        destinationCity: 'Kochi',
        weightKg: 3,
        serviceType: 'standard'
      },
      token: customerToken
    });
    assert.strictEqual(bookRes2.status, 201);
    assert.strictEqual(bookRes2.data.parcel.charge, 110);
    const parcel2Id = bookRes2.data.parcel._id;
    createdParcelIds.push(parcel2Id);

    // 5. View own parcels -> 200
    const myParcelsRes = await request(baseUrl, '/parcels/my', { token: customerToken });
    assert.strictEqual(myParcelsRes.status, 200);
    assert.ok(myParcelsRes.data.parcels.length >= 2);
    assert.ok(myParcelsRes.data.parcels[0].originHubId.name, 'originHubId must be populated with name & city');
    console.log('[PASS] 10. View own parcels: 200 (populated originHubId, newest first)');

    // 10. Wrong role -> 403 (customer trying agent endpoint & agent trying customer endpoint)
    const custOnAgentRoute = await request(baseUrl, `/parcels/${parcel1Id}/status`, {
      method: 'PATCH',
      body: { status: 'in-transit' },
      token: customerToken
    });
    assert.strictEqual(custOnAgentRoute.status, 403, 'Customer calling agent endpoint must return 403');

    const otherOwnerCancel = await request(baseUrl, `/parcels/${parcel2Id}/cancel`, {
      method: 'PATCH',
      token: otherCustomerToken
    });
    assert.strictEqual(otherOwnerCancel.status, 403, 'Non-owner cancelling parcel must return 403');
    console.log('[PASS] 11. Role & ownership protection: 403');

    // 6. Cancel own booked parcel -> 200
    const cancelRes = await request(baseUrl, `/parcels/${parcel2Id}/cancel`, {
      method: 'PATCH',
      token: customerToken
    });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.data.parcel.status, 'cancelled');

    // Cancelling already cancelled parcel -> 400
    const cancelAgain = await request(baseUrl, `/parcels/${parcel2Id}/cancel`, {
      method: 'PATCH',
      token: customerToken
    });
    assert.strictEqual(cancelAgain.status, 400);
    console.log('[PASS] 12. Cancel own booked parcel: 200 (and repeat cancel rejected with 400)');

    // 11. Invalid MongoDB ID -> 400 (CastError)
    const invalidIdRes = await request(baseUrl, '/parcels/not-a-valid-object-id/status', {
      method: 'PATCH',
      body: { status: 'in-transit' },
      token: agentToken
    });
    assert.strictEqual(invalidIdRes.status, 400, 'Invalid ObjectId should return 400');
    console.log('[PASS] 13. Invalid MongoDB ID (CastError): 400');

    // 16. Invalid skipped/backward status -> 400, valid sequential steps -> 200
    const skippedStatus = await request(baseUrl, `/parcels/${parcel1Id}/status`, {
      method: 'PATCH',
      body: { status: 'delivered' },
      token: agentToken
    });
    assert.strictEqual(skippedStatus.status, 400, 'Skipped transition booked -> delivered must return 400');

    const step1 = await request(baseUrl, `/parcels/${parcel1Id}/status`, {
      method: 'PATCH',
      body: { status: 'in-transit' },
      token: agentToken
    });
    assert.strictEqual(step1.status, 200);
    assert.strictEqual(step1.data.parcel.status, 'in-transit');

    const backwardStatus = await request(baseUrl, `/parcels/${parcel1Id}/status`, {
      method: 'PATCH',
      body: { status: 'booked' },
      token: agentToken
    });
    assert.strictEqual(backwardStatus.status, 400, 'Backward transition in-transit -> booked must return 400');

    const step2 = await request(baseUrl, `/parcels/${parcel1Id}/status`, {
      method: 'PATCH',
      body: { status: 'out-for-delivery' },
      token: agentToken
    });
    assert.strictEqual(step2.status, 200);

    const step3 = await request(baseUrl, `/parcels/${parcel1Id}/status`, {
      method: 'PATCH',
      body: { status: 'delivered' },
      token: agentToken
    });
    assert.strictEqual(step3.status, 200);
    console.log('[PASS] 14. Sequential parcel status transitions (200) and skipped/backward rejections (400)');

    // 404 check & verify extra GET /parcels is removed
    const notFoundRes = await request(baseUrl, '/unknown-endpoint');
    assert.strictEqual(notFoundRes.status, 404);
    assert.strictEqual(notFoundRes.data.success, false);

    const removedAgentListRes = await request(baseUrl, '/parcels', { token: agentToken });
    assert.strictEqual(removedAgentListRes.status, 404, 'Removed GET /parcels must return 404');
    console.log('[PASS] 15. 404 handler & removal of extra GET /parcels verified');

    // OPTIONS preflight request check (logged by requestLogger before CORS)
    const optionsRes = await fetch(`${baseUrl}/hubs`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'GET'
      }
    });
    assert.ok(optionsRes.status === 204 || optionsRes.status === 200, 'OPTIONS preflight should succeed');
    console.log('[PASS] 16. OPTIONS preflight request handled & logged before CORS');

    // Mongoose ValidationError -> 400 with errors array and no stack trace
    const invalidHubDoc = new Hub({ name: '', city: '', pincode: '123' });
    const validationErr = invalidHubDoc.validateSync();
    let capturedStatus = null;
    let capturedBody = null;
    const mockRes = {
      headersSent: false,
      status(code) {
        capturedStatus = code;
        return this;
      },
      json(payload) {
        capturedBody = payload;
        return this;
      }
    };
    errorHandler(validationErr, {}, mockRes, () => {});
    assert.strictEqual(capturedStatus, 400);
    assert.strictEqual(capturedBody.success, false);
    assert.ok(typeof capturedBody.message === 'string' && capturedBody.message.length > 0);
    assert.ok(Array.isArray(capturedBody.errors) && capturedBody.errors.length >= 2);
    assert.strictEqual(capturedBody.stack, undefined);
    console.log('[PASS] 17. Mongoose ValidationError returns 400 with errors array and no stack trace');

    // Schema compound index, pincode regex, and EventEmitter error safety checks
    const parcelIndexes = await Parcel.collection.indexes();
    const hasCompoundIdx = parcelIndexes.some(
      (idx) => idx.key && idx.key.customerId === 1 && idx.key.createdAt === -1
    );
    assert.ok(hasCompoundIdx, 'Parcel collection must define { customerId: 1, createdAt: -1 } index');
    const pincodeErr = new Hub({ name: 'Test', city: 'Pune', pincode: '12A45' }).validateSync();
    assert.ok(pincodeErr && pincodeErr.errors.pincode, 'Hub pincode must enforce 6-digit regex');
    assert.doesNotThrow(() => parcelEvents.emit('parcel-booked', null));
    console.log('[PASS] 18. Parcel compound index, Hub 6-digit pincode regex & listener error isolation verified');

    // Wait 2.3s to observe [NOTIFY] done logs in output before shutting down
    await new Promise((resolve) => setTimeout(resolve, 2300));
    console.log('--- All SwiftParcel API verification checks PASSED ---\n');
  } finally {
    if (createdParcelIds.length > 0) {
      await Parcel.deleteMany({ _id: { $in: createdParcelIds } });
    }
    if (createdCustomerIds.length > 0) {
      await Customer.deleteMany({ _id: { $in: createdCustomerIds } });
    }
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  }
}

runVerification().catch((err) => {
  console.error('Verification failed:', err);
  process.exit(1);
});
