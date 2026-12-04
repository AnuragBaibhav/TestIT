const Redis = require('ioredis');
const env = require('./env');
const logger = require('../utils/logger');

if (!env.REDIS_ENABLED) {
  logger.info('Redis disabled; running without Redis-backed features');
  module.exports = null;
  return;
}

const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
  enableReadyCheck: false,
  retryStrategy(times) {
    return Math.min(times * 200, 3000);
  }
});

redis.on('connect', () => logger.info('Redis connected'));
redis.on('error', (err) => logger.warn(`Redis warning: ${err.message}`));

module.exports = redis;
