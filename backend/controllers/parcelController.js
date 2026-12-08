const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');

const STATUS_PROGRESSION = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered'
};

/**
 * Computes parcel charge on the server.
 * Standard: 50 + (20 * weightKg)
 * Express: (50 + 20 * weightKg) * 1.5
 * Rounded to the nearest rupee.
 */
function calculateParcelCharge(weightKg, serviceType) {
  const baseCharge = 50 + 20 * Number(weightKg);
  const finalCharge = serviceType === 'express' ? baseCharge * 1.5 : baseCharge;
  return Math.round(finalCharge);
}

/**
 * Generates a unique tracking ID in the format SP + timestamp + 3 random digits.
 */
function generateTrackingId() {
  const randomDigits = Math.floor(100 + Math.random() * 900);
  return `SP${Date.now()}${randomDigits}`;
}

/**
 * POST /api/v1/parcels
 * Customer-only endpoint to book a parcel.
 */
async function createParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    const originHub = await Hub.findById(originHubId);
    if (!originHub) {
      return res.status(400).json({
        success: false,
        message: 'Origin hub does not exist.'
      });
    }

    if (!originHub.isOperational) {
      return res.status(400).json({
        success: false,
        message: 'Selected origin hub is currently non-operational.'
      });
    }

    const numericWeight = Number(weightKg);
    const serverCharge = calculateParcelCharge(numericWeight, serviceType);
    const trackingId = generateTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId: originHub._id,
      destinationCity: destinationCity.trim(),
      weightKg: numericWeight,
      serviceType,
      charge: serverCharge,
      status: 'booked'
    });

    const customer = await Customer.findById(req.user.id).select('email').lean();

    // Emit asynchronous notification event without blocking the HTTP 201 response
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail: customer ? customer.email : 'unknown@swiftparcel.com'
    });

    return res.status(201).json({
      success: true,
      message: 'Parcel booked successfully.',
      parcel
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/v1/parcels/my
 * Customer-only endpoint returning parcels booked by the logged-in customer.
 */
async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city')
      .lean();

    return res.status(200).json({
      success: true,
      parcels
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/cancel
 * Owner-only endpoint to cancel a parcel that is still in 'booked' status.
 */
async function cancelParcel(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.'
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels.'
      });
    }

    if (parcel.status !== 'booked') {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a parcel with status '${parcel.status}'. Only booked parcels can be cancelled.`
      });
    }

    parcel.status = 'cancelled';
    await parcel.save();
    await parcel.populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      message: 'Parcel cancelled successfully.',
      parcel
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/parcels/:id/status
 * Agent-only endpoint allowing exactly one forward step along the delivery pipeline.
 */
async function updateParcelStatus(req, res, next) {
  try {
    const { status } = req.body || {};
    const validStatuses = ['booked', 'in-transit', 'out-for-delivery', 'delivered', 'cancelled'];

    if (typeof status !== 'string' || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid target parcel status.'
      });
    }

    const parcel = await Parcel.findById(req.params.id);
    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found.'
      });
    }

    const expectedNextStatus = STATUS_PROGRESSION[parcel.status];
    if (!expectedNextStatus || status !== expectedNextStatus) {
      return res.status(400).json({
        success: false,
        message: expectedNextStatus
          ? `Invalid status transition from '${parcel.status}' to '${status}'. Expected next status: '${expectedNextStatus}'.`
          : `Parcel in '${parcel.status}' status cannot transition further.`
      });
    }

    parcel.status = status;
    await parcel.save();
    await parcel.populate('originHubId', 'name city');
    await parcel.populate('customerId', 'name email');

    return res.status(200).json({
      success: true,
      message: `Parcel status updated to '${status}'.`,
      parcel
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createParcel,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
  calculateParcelCharge
};
