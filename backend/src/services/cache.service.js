// services/cache.service.js — Redis Cache Service
const { getRedis } = require('../config/redis');
const logger = require('../utils/logger');

/**
 * Get value from cache
 */
const getCache = async (key) => {
  const redis = getRedis();
  if (!redis) return null;
  try {
    const data = await redis.get(key);
    return data ? JSON.parse(data) : null;
  } catch (err) {
    logger.warn(`Cache GET failed for key ${key}:`, err.message);
    return null;
  }
};

/**
 * Set value in cache with TTL (seconds)
 */
const setCache = async (key, value, ttl = 300) => {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.setex(key, ttl, JSON.stringify(value));
  } catch (err) {
    logger.warn(`Cache SET failed for key ${key}:`, err.message);
  }
};

/**
 * Delete cache key
 */
const deleteCache = async (key) => {
  const redis = getRedis();
  if (!redis) return;
  try {
    await redis.del(key);
  } catch (err) {
    logger.warn(`Cache DEL failed for key ${key}:`, err.message);
  }
};

/**
 * Delete multiple keys by pattern
 */
const deleteCachePattern = async (pattern) => {
  const redis = getRedis();
  if (!redis) return;
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) await redis.del(...keys);
  } catch (err) {
    logger.warn(`Cache pattern DEL failed for ${pattern}:`, err.message);
  }
};

/**
 * Get or set cache (cache-aside pattern)
 */
const getOrSet = async (key, fetchFn, ttl = 300) => {
  const cached = await getCache(key);
  if (cached !== null) return cached;
  const data = await fetchFn();
  await setCache(key, data, ttl);
  return data;
};

module.exports = { getCache, setCache, deleteCache, deleteCachePattern, getOrSet };
