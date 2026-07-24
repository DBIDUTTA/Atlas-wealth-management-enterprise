// services/audit.service.js — Audit Trail Service
const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/**
 * Create an audit log entry
 */
const createAuditLog = async (data) => {
  try {
    await AuditLog.create(data);
  } catch (err) {
    // Never let audit failures break business logic
    logger.error('Audit log creation failed:', err.message);
  }
};

/**
 * Get paginated audit logs for an organization
 */
const getAuditLogs = async ({ organizationId, userId, resourceType, action, startDate, endDate, page = 1, limit = 50 }) => {
  const filter = {};
  if (organizationId) filter.organizationId = organizationId;
  if (userId) filter.userId = userId;
  if (resourceType) filter.resourceType = resourceType;
  if (action) filter.action = action;
  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  const skip = (page - 1) * limit;
  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'firstName lastName email role'),
    AuditLog.countDocuments(filter),
  ]);

  return { logs, total, page, limit };
};

module.exports = { createAuditLog, getAuditLogs };
