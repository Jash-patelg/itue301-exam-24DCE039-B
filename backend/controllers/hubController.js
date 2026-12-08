const Hub = require('../models/Hub');
const { appCache, HUBS_CACHE_KEY } = require('../utils/cache');

/**
 * GET /api/v1/hubs
 * Returns all hubs with in-memory caching (TTL 60s) and X-Cache HIT/MISS header.
 */
async function getHubs(req, res, next) {
  try {
    const cachedHubs = appCache.get(HUBS_CACHE_KEY);
    if (cachedHubs !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        hubs: cachedHubs
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    appCache.set(HUBS_CACHE_KEY, hubs);

    res.set('X-Cache', 'MISS');
    return res.status(200).json({
      success: true,
      hubs
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to update hub operational status and invalidate hubs cache.
 */
async function updateHubStatus(req, res, next) {
  try {
    const { isOperational } = req.body || {};

    if (typeof isOperational !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isOperational must be a boolean value.'
      });
    }

    const hub = await Hub.findByIdAndUpdate(
      req.params.id,
      { isOperational },
      { new: true, runValidators: true }
    );

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found.'
      });
    }

    appCache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      message: 'Hub operational status updated.',
      hub
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getHubs,
  updateHubStatus
};
