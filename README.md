# SwiftParcel Courier Booking & Tracking System

**Student ID:** `24DCE039`  
**University:** CHARUSAT  
**Course / Examination:** ITUE301 — Advanced Web Development Frameworks (SET A)

---

## 1. Project Name

**SwiftParcel Courier Booking & Tracking System**

---

## 2. Project Overview

SwiftParcel is a full-stack MERN courier booking, parcel tracking, and delivery operations system. Customers can register, sign in, book Standard or Express parcels from operational hubs with server-verified pricing, filter shipments client-side by delivery status, and cancel booked parcels. Delivery agents access a lazy-loaded, role-protected Agent Panel, while the backend uses `node-cache` for hub lookups with automatic invalidation and Node.js `EventEmitter` for non-blocking asynchronous SMS notification dispatch.

---

## 3. Features

- **Customer Authentication:** Public customer registration (always assigned role `customer`, password hashed via `bcrypt`) and JWT login (`1h` expiry) with persistent `localStorage` session state via React Context API.
- **Parcel Booking (`/book`):** Fetches hubs from `GET /api/v1/hubs`, calculates live estimated charges during render (`50 + 20 × weightKg`, `× 1.5` for Express, rounded to nearest rupee), and submits to `POST /api/v1/parcels` where the server recalculates charge and generates a unique `SP...` tracking ID.
- **My Parcels & Client-Side Filtering (`/my-parcels`):** Fetches customer shipments once via `GET /api/v1/parcels/my`, handles `401` logout/redirect, filters client-side via an HTML `<select>` dropdown (`All`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`), renders conditional `EXPRESS` and coloured status badges in `ParcelCard`, and cancels `booked` parcels via `PATCH /api/v1/parcels/:id/cancel` without full page reload.
- **Protected Lazy-Loaded Agent Panel (`/agent`):** Loaded on demand with `React.lazy` and `Suspense` (`"Loading agent tools..."`), redirecting non-agent users to `/my-parcels`.
- **In-Memory Hub Caching:** `GET /api/v1/hubs` caches `hubs:all` for 60 seconds (`X-Cache: MISS` / `HIT`) and invalidates the cache on `PATCH /api/v1/hubs/:id`.
- **Asynchronous Event Notifications:** Emits `parcel-booked` via custom `EventEmitter` without delaying the HTTP `201` response, simulating a 2-second SMS dispatch with isolated error handling.

---

## 4. Technologies Used

- **Frontend:** React.js 19, Vite 6, React Router DOM 7, JavaScript (ES Modules), CSS3, React Context API, React Hooks, Fetch API
- **Backend:** Node.js, Express.js 4, REST API, JSON Web Tokens (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `EventEmitter`
- **Database:** MongoDB, Mongoose 8

---

## 5. Complete Folder Structure

```text
swiftparcel/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── hubController.js
│   │   └── parcelController.js
│   ├── events/
│   │   └── parcelEvents.js
│   ├── listeners/
│   │   └── notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── scripts/
│   │   ├── seed.js
│   │   └── verifyApi.js
│   ├── utils/
│   │   └── cache.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── postman/
│   └── SwiftParcel.postman_collection.json
├── report/
│   └── 24DCE039_SetA_Report.pdf
├── .env.example
├── .gitignore
└── README.md
```

---

## 6. Installation Requirements

- **Node.js** v18+ (verified on `v24.18.0`)
- **npm** v9+ (verified on `11.16.0`)
- **MongoDB Community Server** (`8.2.3.0`) running locally on `127.0.0.1:27017`
- **Postman Desktop** and **MongoDB Compass** (for manual screenshot evidence)

---

## 7. MongoDB Setup

1. Start the local MongoDB service and confirm connectivity:
   ```bash
   mongosh --quiet --eval "db.runCommand({ ping: 1 })"
   ```
2. Configure `MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel` in `backend/.env`.
3. Seed hubs (3 operational, 1 non-operational) and hashed user accounts:
   ```bash
   cd backend
   npm run seed
   ```
   Seeded accounts:
   - **Agent:** `agent@swiftparcel.com` / `Agent@1234` (`role: "agent"`)
   - **Customer:** `customer@swiftparcel.com` / `Customer@1234` (`role: "customer"`)

---

## 8. Environment Variables

### Backend (`backend/.env` — see `backend/.env.example`)

| Variable | Description | Example |
|---|---|---|
| `PORT` | Express server port | `5000` |
| `MONGO_URI` | MongoDB connection URI | `mongodb://127.0.0.1:27017/swiftparcel` |
| `JWT_SECRET` | Secret key for signing JWT tokens | `replace_with_a_strong_secret_key` |
| `JWT_EXPIRES_IN` | Token lifetime | `1h` |
| `CLIENT_ORIGIN` | Allowed frontend CORS origin | `http://localhost:5173` |

### Frontend (`frontend/.env` — see `frontend/.env.example`)

| Variable | Description | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Backend REST API base URL | `http://localhost:5000/api/v1` |

*(Real `.env` files are excluded from Git via `.gitignore` and must never be committed.)*

---

## 9. Backend Installation and Run Instructions

```bash
cd swiftparcel/backend
npm install
npm run seed
npm start
# or: node server.js
```

---

## 10. Frontend Installation and Run Instructions

```bash
cd swiftparcel/frontend
npm install
npm run dev
```

For production bundle output:

```bash
cd swiftparcel/frontend
npm run build
```

---

## 11. All Eight REST API Endpoints

Base URL: `/api/v1`

| # | Method | Endpoint | Access | Purpose |
|---|---|---|---|---|
| 1 | `POST` | `/auth/register` | Public | Register customer (`role` forced to `customer`, returns `201`) |
| 2 | `POST` | `/auth/login` | Public | Verify password with `bcrypt`, issue `1h` JWT (`id`, `role`) |
| 3 | `GET` | `/hubs` | Public | Return all hubs with `node-cache` (`hubs:all`, TTL 60s) |
| 4 | `PATCH` | `/hubs/:id` | Agent | Update `isOperational` and invalidate `hubs:all` cache |
| 5 | `POST` | `/parcels` | Customer | Validate input, compute server charge, save parcel, emit event (`201`) |
| 6 | `GET` | `/parcels/my` | Customer | Return caller's parcels sorted newest first (`populate originHubId`) |
| 7 | `PATCH` | `/parcels/:id/cancel` | Owner only | Cancel caller's `booked` parcel (`403` for non-owner, `400` otherwise) |
| 8 | `PATCH` | `/parcels/:id/status` | Agent | Advance status one step (`booked → in-transit → out-for-delivery → delivered`) |

---

## 12. Authentication Explanation

Public registration (`POST /api/v1/auth/register`) validates inputs, hashes passwords with `bcrypt` (cost factor 10), and unconditionally sets `role: 'customer'` regardless of client payload fields. Login (`POST /api/v1/auth/login`) retrieves the hidden `password` field via `.select('+password')`, verifies it with `bcrypt.compare`, and issues a signed JWT containing `{ id, role }` with a 1-hour expiry (`expiresIn: '1h'`). Protected routes verify the `Authorization: Bearer <token>` header in `authGuard.js` (returning `401` for missing, invalid, or expired tokens) and enforce role permissions via `authorize(...roles)` (returning `403` for unauthorized roles).

---

## 13. Middleware Execution Pipeline

Configured in `backend/server.js` in exact order:

1. `requestLogger` (`middleware/requestLogger.js`) — Registered first (before CORS) so every incoming request including `OPTIONS` preflight is logged via `res.on('finish')` as `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]`.
2. `cors(...)` — Configures `CLIENT_ORIGIN` and exposes the `X-Cache` header.
3. `express.json()` — Parses incoming JSON bodies.
4. API routers (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`), applying route-level `authGuard`, `authorize(...)`, and `validateParcel` before database queries.
5. `notFoundHandler` (`middleware/errorHandler.js`) — Returns JSON `404` for unmatched routes.
6. `errorHandler` (`middleware/errorHandler.js`) — Registered last; formats `ValidationError` (`400` with `errors` array), duplicate key `11000` (`409`), and `CastError` (`400`) into clean JSON `{ success: false, message }` without exposing stack traces.

---

## 14. Mongoose Schemas and Validations

All schemas enable `{ timestamps: true }` and bind explicit collection names (`Customer`, `Hub`, `Parcel`):

- **Customer (`Customer`):** `name` (String, required), `email` (String, required, unique, lowercase), `password` (String, required, `select: false`), `phone` (String), `role` (enum `['customer', 'agent', 'admin']`, default `'customer'`).
- **Hub (`Hub`):** `name` (String, required), `city` (String, required), `pincode` (String, required, regex `/^\d{6}$/`), `isOperational` (Boolean, default `true`).
- **Parcel (`Parcel`):** `trackingId` (String, required, unique), `customerId` (ObjectId ref `Customer`, required), `originHubId` (ObjectId ref `Hub`, required), `destinationCity` (String, required), `weightKg` (Number, required, min `0.1`, max `30`), `serviceType` (enum `['standard', 'express']`, default `'standard'`), `charge` (Number, min `0`), `status` (enum `['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled']`, default `'booked'`). Compound index: `{ customerId: 1, createdAt: -1 }`.

---

## 15. Richardson Maturity Model Level and Two-Line Justification

SwiftParcel implements **Level 2** of the Richardson Maturity Model because it organizes capabilities around distinct resource URIs (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) using semantically accurate HTTP verbs (`GET`, `POST`, `PATCH`) rather than tunneling actions through a single endpoint. It returns standard HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`) to convey outcomes cleanly, without adding Level 3 HATEOAS hypermedia links.

---

## 16. Lazy-Loading Explanation

In `frontend/src/App.jsx`, `AgentPanel` is imported dynamically using `React.lazy(() => import('./pages/AgentPanel'))` and wrapped in `<Suspense fallback={<div className="card state-card">Loading agent tools...</div>}>` inside `<ProtectedRoute allowedRoles={['agent']} redirectTo="/my-parcels">`. Because Vite code-splits dynamic `import()` boundaries, customer sessions on `/`, `/book`, and `/my-parcels` never download `AgentPanel` code unless an authenticated agent navigates to `/agent`.

---

## 17. Baseline and Lazy-Loaded Bundle-Size Comparison Table

Measured with `vite build` (`vite v6.4.6`) on the final UI-polished codebase:

| Build Configuration | Main JS Bundle File | Main JS Size | Main JS (gzip) | AgentPanel Chunk File | AgentPanel Size |
|---|---|---|---|---|---|
| Eager Import (Baseline) | `dist/assets/index-Bbd7Zop6.js` | `282.04 kB` | `88.89 kB` | None (bundled in main) | `0 kB` |
| Lazy Loaded (`React.lazy`) | `dist/assets/index-B2m-Tuwq.js` | `282.40 kB` | `89.17 kB` | `dist/assets/AgentPanel-D5onc6fk.js` | `1.05 kB` (`0.51 kB` gzip) |

*(Vite splits `AgentPanel` into a separate `1.05 kB` chunk while adding ~`0.36 kB` `__vitePreload` dynamic-import runtime overhead to the main entry bundle.)*

---

## 18. Cache Performance Measurement Table

### Latest Automated `fetch()` & Server `requestLogger` Measurements (`npm test`)

Measured on `GET /api/v1/hubs` during the final `backend/scripts/verifyApi.js` execution (`18/18` passing). `verifyApi.js` measures client-side elapsed time around `fetch()` (including Node HTTP localhost overhead), while `requestLogger` records Express server processing time on `res.on('finish')`. These are **not** Postman GUI timings.

| Request # | Automated `fetch()` `X-Cache: MISS` (ms) | Automated `fetch()` `X-Cache: HIT` (ms) | Server `requestLogger` MISS (ms) | Server `requestLogger` HIT (ms) |
|---|---|---|---|---|
| 1 | `16.32` | `11.07` | `4.58` | `0.75` |
| 2 | `2.99` | `4.40` | `2.13` | `0.51` |
| 3 | `14.50` | `13.65` | `2.22` | `0.45` |
| **Average** | **`11.27 ms`** | **`9.71 ms`** | **`2.98 ms`** | **`0.57 ms`** |

### Postman GUI Measurements (Pending Manual Capture)

| Request # | Postman `X-Cache: MISS` (ms) | Postman `X-Cache: HIT` (ms) | Status |
|---|---|---|---|
| 1 | *Pending* | *Pending* | Pending manual Postman GUI run |
| 2 | *Pending* | *Pending* | Pending manual Postman GUI run |
| 3 | *Pending* | *Pending* | Pending manual Postman GUI run |
| **Average** | ***Pending*** | ***Pending*** | **Pending manual Postman GUI run** |

---

## 19. Cache Average Calculation

Using the latest automated `fetch()` measurements above:

$$\text{Average MISS} = \frac{16.32 + 2.99 + 14.50}{3} = \frac{33.81}{3} = 11.27\text{ ms}$$

$$\text{Average HIT} = \frac{11.07 + 4.40 + 13.65}{3} = \frac{29.12}{3} = 9.71\text{ ms}$$

And using the corresponding server `requestLogger` durations:

$$\text{Server Avg MISS} = \frac{4.58 + 2.13 + 2.22}{3} = 2.98\text{ ms}, \qquad \text{Server Avg HIT} = \frac{0.75 + 0.51 + 0.45}{3} = 0.57\text{ ms}$$

---

## 20. EventEmitter Workflow

1. `backend/events/parcelEvents.js` defines `class ParcelEvents extends EventEmitter {}` and exports a single shared instance `parcelEvents`.
2. `backend/listeners/notificationListener.js` registers a `'parcel-booked'` listener once during startup (`registerNotificationListeners()` in `server.js`).
3. Inside `parcelController.js` (`createParcel`), after saving the parcel to MongoDB, `parcelEvents.emit('parcel-booked', { trackingId, destinationCity, customerEmail })` fires synchronously without `await`, and Express responds immediately with HTTP `201`.
4. The listener logs `[NOTIFY] start`, validates payload fields inside `try/catch`, and triggers a non-blocking 2-second `setTimeout` (`simulateSmsDispatch`) with `.catch(...)` error isolation before logging `[NOTIFY] done`.

---

## 21. Actual Notification Timing Evidence

Captured from the live `npm test` (`verifyApi.js`) console output:

```text
[2026-12-08T09:07:15.127Z] [NOTIFY] start - Dispatching SMS notification for SP1796720835124518 (Hyderabad) to verify_c1_1796720834465@swiftparcel.com
[POST] [/api/v1/parcels] [201] [5.49 ms]
[PASS] 9. Book parcel: 201 (charge=₹135, returned in 19ms before 2s async notify)
...
[2026-12-08T09:07:17.129Z] [NOTIFY] done - SMS sent for SP1796720835124518 to verify_c1_1796720834465@swiftparcel.com (Destination: Hyderabad)
```

`[POST] [/api/v1/parcels] [201]` finished in `5.49 ms` (`19 ms` client round-trip), whereas `[NOTIFY] done` completed `2002 ms` later (`09:07:15.127Z` → `09:07:17.129Z`).

---

## 22. Three-Instance Scaling Analysis

When running three backend instances behind a load balancer, in-memory `node-cache` becomes inconsistent because an agent calling `PATCH /api/v1/hubs/:id` invalidates `hubs:all` only on the instance serving that request while the other two instances continue serving stale hub data until TTL expiry. Similarly, an in-process `EventEmitter` only delivers `parcel-booked` events inside the originating Node process and cannot share workloads or retries across instances. To preserve stateless service design, replace `node-cache` with a centralized **Redis** cache and replace the in-process `EventEmitter` with a shared message broker such as **RabbitMQ** or **Kafka** consumed by independent background workers.

---

## 23. Automated Testing Results

- **Backend Syntax Validation (`node --check` across all `.js` files excluding `node_modules`):** Passed (`Backend JS syntax check OK`).
- **Live Automated API Verification (`npm test` -> `backend/scripts/verifyApi.js`):** All **18 test groups passed** against local MongoDB (`127.0.0.1/swiftparcel`):
  1. Customer registration (`201`, role forced to `customer`, password omitted).
  2. Duplicate email registration (`409`).
  3. Customer login (`200`, JWT payload `{ id, role }` and `1h` expiry verified).
  4. Seeded agent login (`200`).
  5. Missing, invalid, and expired JWT rejection (`401`).
  6. `node-cache` `X-Cache: MISS`/`HIT` and `PATCH /api/v1/hubs/:id` cache invalidation.
  7. Invalid parcel input and weight bounds `< 0.1` / `> 30` (`400`).
  8. Non-operational hub and nonexistent valid-ObjectId hub booking (`400`).
  9. Server-side Express charge calculation (`2 kg` Express = `₹135`, client charge ignored) and non-blocking HTTP `201`.
  10. `GET /api/v1/parcels/my` (`200`, `originHubId` populated, sorted newest first).
  11. Role protection and non-owner cancellation rejection (`403`).
  12. Owner booking cancellation (`200`) and repeat cancellation rejection (`400`).
  13. Invalid MongoDB ObjectId `CastError` (`400`).
  14. Sequential parcel status transitions (`200`) and skipped/backward transition rejections (`400`).
  15. `404` handler and removal of extra `GET /api/v1/parcels` route (`404`).
  16. `OPTIONS /api/v1/hubs` preflight logged by `requestLogger` before CORS (`204`).
  17. Mongoose `ValidationError` formatting (`400` with `errors` array, no stack trace).
  18. Parcel compound index `{ customerId: 1, createdAt: -1 }`, Hub 6-digit pincode regex, and listener error isolation.
- **Frontend Production Build (`npm run build`):** Passed (`dist/assets/index-B2m-Tuwq.js` `282.40 kB`, separate `dist/assets/AgentPanel-D5onc6fk.js` `1.05 kB`).
- **Live Browser Verification (`http://localhost:5173`):** Verified customer login, booking two parcels (`₹135` Express, `₹110` Standard), client-side status `<select>` dropdown (`All`, `booked`, `in-transit`, `out-for-delivery`, `delivered`, `cancelled`), parcel cancellation updating state to `cancelled`, and zero console/network errors.

---

## 24. Manual Tests Still Pending

The following manual GUI captures remain pending by the student for final submission evidence:

1. **Postman Desktop Collection Run (`postman/SwiftParcel.postman_collection.json`):** Capture screenshots of `POST /api/v1/parcels` (`201`), an actual `400` or `409` response, `X-Cache: MISS` and `X-Cache: HIT` headers, and record the 3 `MISS` / 3 `HIT` Postman GUI timings.
2. **Browser DevTools Slow 3G Network Screenshot:** Capture DevTools Network tab under `Slow 3G` showing `AgentPanel-*.js` omitted on `/my-parcels` and loaded on `/agent`.
3. **Backend Console Terminal Screenshot:** Capture a terminal screenshot showing `[POST] [/api/v1/parcels] [201]` logged before `[NOTIFY] done`.
4. **MongoDB Compass / Atlas Screenshot:** Capture an actual saved `Parcel` document inside the `Parcel` collection.
