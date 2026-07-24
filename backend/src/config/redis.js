// config/redis.js — Redis Connection
const Redis = require('ioredis');
const logger = require('../utils/logger');

let redisClient = null;

const connectRedis = async () => {
  try {
    const config = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
      retryStrategy: (times) => {
        if (times > 10) {
          logger.warn('Redis: max retries reached. Giving up.');
          return null;
        }
        return Math.min(times * 200, 3000);
      },
      lazyConnect: true,
    };
    if (process.env.REDIS_PASSWORD) {
      config.password = process.env.REDIS_PASSWORD;
    }
    redisClient = new Redis(config);
    await redisClient.connect();
    logger.info('Redis connected successfully');
    redisClient.on('error', (err) => logger.warn('Redis error:', err.message));
    redisClient.on('reconnecting', () => logger.info('Redis reconnecting...'));
  } catch (err) {
    logger.warn(`Redis not available: ${err.message}. Continuing without cache.`);
    redisClient = null;
  }
};

const getRedis = () => redisClient;

module.exports = { connectRedis, getRedis };
