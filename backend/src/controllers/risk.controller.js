// controllers/risk.controller.js
const RiskAlert = require('../models/RiskAlert');
const Portfolio = require('../models/Portfolio');
const { runPreTradeChecks, getPortfolioRisk } = require('../services/risk.service');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const { createAuditLog } = require('../services/audit.service');
const { AUDIT_ACTION } = require('../utils/constants');

exports.getAlerts = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.portfolioId) filter.portfolioId = req.query.portfolioId;
  if (req.query.isResolved !== undefined) filter.isResolved = req.query.isResolved === 'true';
  if (req.query.severity) filter.severity = req.query.severity;
  const [alerts, total] = await Promise.all([
    RiskAlert.find(filter)
      .populate('portfolioId', 'name portfolioId')
      .populate('clientId', 'firstName lastName')
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    RiskAlert.countDocuments(filter),
  ]);
  res.json(paginatedResponse(alerts, total, page, limit));
};

exports.resolveAlert = async (req, res) => {
  const alert = await RiskAlert.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { isResolved: true, resolvedAt: new Date(), resolvedBy: req.user._id, resolutionNotes: req.body.notes },
    { new: true }
  );
  if (!alert) return res.status(404).json(errorResponse('Alert not found'));
  res.json(apiResponse(true, 'Alert resolved', alert));
};

exports.overrideAlert = async (req, res) => {
  if (!req.body.reason) return res.status(400).json(errorResponse('Override reason is required'));
  const alert = await RiskAlert.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId, overrideAllowed: true },
    { overriddenBy: req.user._id, overriddenAt: new Date(), overrideReason: req.body.reason, isResolved: true, resolvedAt: new Date() },
    { new: true }
  );
  if (!alert) return res.status(404).json(errorResponse('Alert not found or override not permitted'));
  await createAuditLog({
    organizationId: req.organizationId,
    userId: req.user._id,
    userEmail: req.user.email,
    userRole: req.user.role,
    action: AUDIT_ACTION.OVERRIDE,
    resourceType: 'risk_alert',
    resourceId: alert._id,
    description: `Risk alert overridden: ${req.body.reason}`,
    success: true,
  });
  res.json(apiResponse(true, 'Alert overridden', alert));
};

exports.runPreTradeCheck = async (req, res) => {
  const portfolio = await Portfolio.findOne({ _id: req.body.portfolioId, organizationId: req.organizationId });
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  const result = await runPreTradeChecks(req.body, portfolio, req.organization);
  res.json(apiResponse(true, 'Pre-trade risk check results', result));
};

exports.getPortfolioRiskSummary = async (req, res) => {
  const risk = await getPortfolioRisk(req.params.portfolioId, req.organizationId);
  res.json(apiResponse(true, 'Portfolio risk summary', risk));
};
