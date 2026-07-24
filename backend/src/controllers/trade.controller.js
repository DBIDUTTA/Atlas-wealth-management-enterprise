// controllers/trade.controller.js
const Trade = require('../models/Trade');
const { submitTrade, approveTrade, rejectTrade } = require('../services/trade.service');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate, buildSortOptions } = require('../utils/pagination');
const WorkflowStep = require('../models/WorkflowStep');

exports.submitTrade = async (req, res) => {
  const trade = await submitTrade(req.body, req.user, req.organization);
  res.status(201).json(apiResponse(true, 'Trade submitted successfully', trade));
};

exports.getTrades = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.portfolioId) filter.portfolioId = req.query.portfolioId;
  if (req.query.clientId) filter.clientId = req.query.clientId;
  if (req.query.advisorId) filter.advisorId = req.query.advisorId;
  if (req.query.symbol) filter.symbol = req.query.symbol.toUpperCase();
  if (req.query.side) filter.side = req.query.side;
  if (req.query.startDate || req.query.endDate) {
    filter.createdAt = {};
    if (req.query.startDate) filter.createdAt.$gte = new Date(req.query.startDate);
    if (req.query.endDate) filter.createdAt.$lte = new Date(req.query.endDate);
  }
  const [trades, total] = await Promise.all([
    Trade.find(filter)
      .populate('portfolioId', 'name portfolioId')
      .populate('clientId', 'firstName lastName clientId')
      .populate('advisorId', 'firstName lastName')
      .sort(buildSortOptions(req.query) || { createdAt: -1 })
      .skip(skip).limit(limit),
    Trade.countDocuments(filter),
  ]);
  res.json(paginatedResponse(trades, total, page, limit));
};

exports.getTrade = async (req, res) => {
  const trade = await Trade.findOne({ _id: req.params.id, organizationId: req.organizationId })
    .populate('portfolioId', 'name portfolioId currentValue')
    .populate('clientId', 'firstName lastName email')
    .populate('advisorId', 'firstName lastName email')
    .populate('managerApproval.approvedBy', 'firstName lastName');
  if (!trade) return res.status(404).json(errorResponse('Trade not found'));
  const workflow = await WorkflowStep.find({ tradeId: trade._id }).sort({ order: 1 });
  res.json(apiResponse(true, 'Trade details', { trade, workflow }));
};

exports.approveTrade = async (req, res) => {
  const trade = await approveTrade(req.params.id, req.user._id, req.body.notes);
  res.json(apiResponse(true, 'Trade approved', trade));
};

exports.rejectTrade = async (req, res) => {
  if (!req.body.reason) return res.status(400).json(errorResponse('Rejection reason is required'));
  const trade = await rejectTrade(req.params.id, req.user._id, req.body.reason);
  res.json(apiResponse(true, 'Trade rejected', trade));
};

exports.cancelTrade = async (req, res) => {
  const trade = await Trade.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!trade) return res.status(404).json(errorResponse('Trade not found'));
  const cancellableStatuses = ['draft', 'validated', 'pending_approval'];
  if (!cancellableStatuses.includes(trade.status)) {
    return res.status(400).json(errorResponse(`Cannot cancel trade in ${trade.status} status`));
  }
  await Trade.findByIdAndUpdate(trade._id, {
    status: 'cancelled',
    cancelledAt: new Date(),
    cancellationReason: req.body.reason,
  });
  const { emitTradeUpdate } = require('../config/socket');
  emitTradeUpdate(trade._id.toString(), { status: 'cancelled' });
  res.json(apiResponse(true, 'Trade cancelled'));
};

exports.getTradeStats = async (req, res) => {
  const stats = await Trade.aggregate([
    { $match: { organizationId: req.organizationId } },
    { $group: { _id: '$status', count: { $sum: 1 }, totalAmount: { $sum: '$estimatedAmount' } } },
  ]);
  res.json(apiResponse(true, 'Trade statistics', stats));
};
