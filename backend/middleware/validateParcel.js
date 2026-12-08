/**
 * Validates parcel creation payload before any database query.
 */
function validateParcel(req, res, next) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (typeof originHubId !== 'string' || originHubId.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'originHubId is required.'
    });
  }

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity must be a non-empty string.'
    });
  }

  const parsedWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    typeof weightKg === 'boolean' ||
    Number.isNaN(parsedWeight) ||
    !Number.isFinite(parsedWeight)
  ) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be a valid number.'
    });
  }

  if (parsedWeight < 0.1 || parsedWeight > 30) {
    return res.status(400).json({
      success: false,
      message: 'weightKg must be between 0.1 and 30 kg.'
    });
  }

  if (serviceType !== 'standard' && serviceType !== 'express') {
    return res.status(400).json({
      success: false,
      message: 'serviceType must be either standard or express.'
    });
  }

  return next();
}

module.exports = validateParcel;
