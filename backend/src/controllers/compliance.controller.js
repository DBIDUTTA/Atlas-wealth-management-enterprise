// controllers/compliance.controller.js
const ComplianceRule = require('../models/ComplianceRule');
const ComplianceAlert = require('../models/ComplianceAlert');
const { checkTradeCompliance, runComplianceScan } = require('../services/compliance.service');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');

exports.createRule = async (req, res) => {
  const rule = await ComplianceRule.create({ ...req.body, organizationId: req.organizationId, createdBy: req.user._id });
  res.status(201).json(apiResponse(true, 'Compliance rule created', rule));
};

exports.getRules = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.type) filter.type = req.query.type;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  const [rules, total] = await Promise.all([
    ComplianceRule.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    ComplianceRule.countDocuments(filter),
  ]);
  res.json(paginatedResponse(rules, total, page, limit));
};

exports.updateRule = async (req, res) => {
  const rule = await ComplianceRule.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    req.body,
    { new: true, runValidators: true }
  );
  if (!rule) return res.status(404).json(errorResponse('Rule not found'));
  res.json(apiResponse(true, 'Rule updated', rule));
};

exports.deleteRule = async (req, res) => {
  const rule = await ComplianceRule.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { isActive: false },
    { new: true }
  );
  if (!rule) return res.status(404).json(errorResponse('Rule not found'));
  res.json(apiResponse(true, 'Rule deactivated'));
};

exports.getAlerts = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.severity) filter.severity = req.query.severity;
  if (req.query.portfolioId) filter.portfolioId = req.query.portfolioId;
  const [alerts, total] = await Promise.all([
    ComplianceAlert.find(filter)
      .populate('ruleId', 'name type severity')
      .populate('portfolioId', 'name portfolioId')
      .populate('clientId', 'firstName lastName')
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    ComplianceAlert.countDocuments(filter),
  ]);
  res.json(paginatedResponse(alerts, total, page, limit));
};

exports.acknowledgeAlert = async (req, res) => {
  const alert = await ComplianceAlert.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { status: 'acknowledged', acknowledgedBy: req.user._id, acknowledgedAt: new Date(), actionTaken: req.body.actionTaken },
    { new: true }
  );
  if (!alert) return res.status(404).json(errorResponse('Alert not found'));
  res.json(apiResponse(true, 'Alert acknowledged', alert));
};

exports.resolveAlert = async (req, res) => {
  const alert = await ComplianceAlert.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { status: 'resolved', resolvedBy: req.user._id, resolvedAt: new Date(), actionTaken: req.body.actionTaken },
    { new: true }
  );
  if (!alert) return res.status(404).json(errorResponse('Alert not found'));
  res.json(apiResponse(true, 'Alert resolved', alert));
};

exports.runScan = async (req, res) => {
  const result = await runComplianceScan(req.organizationId);
  res.json(apiResponse(true, 'Compliance scan completed', result));
};
