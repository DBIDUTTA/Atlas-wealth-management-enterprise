// controllers/audit.controller.js
const { getAuditLogs } = require('../services/audit.service');
const { apiResponse, paginatedResponse } = require('../utils/apiResponse');

exports.getAuditLogs = async (req, res) => {
  const { userId, resourceType, action, startDate, endDate, page, limit } = req.query;
  const result = await getAuditLogs({
    organizationId: req.isSuperAdmin ? req.query.organizationId : req.organizationId,
    userId,
    resourceType,
    action,
    startDate,
    endDate,
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 50,
  });
  res.json(paginatedResponse(result.logs, result.total, result.page, result.limit));
};
