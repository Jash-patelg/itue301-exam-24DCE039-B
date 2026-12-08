const NodeCache = require('node-cache');

const HUBS_CACHE_KEY = 'hubs:all';

// In-memory cache with 60-second TTL for frequently accessed hub data
const appCache = new NodeCache({ stdTTL: 60, checkperiod: 120 });

module.exports = {
  appCache,
  HUBS_CACHE_KEY
};
