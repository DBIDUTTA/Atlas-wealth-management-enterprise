// controllers/portfolio.controller.js
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate, buildSortOptions } = require('../utils/pagination');
const { recalculatePortfolio } = require('../services/portfolio.service');
const { getPortfolioRisk } = require('../services/risk.service');
const { validateTenantOwnership } = require('../middleware/tenant');

exports.createPortfolio = async (req, res) => {
  const portfolio = await Portfolio.create({
    ...req.body,
    organizationId: req.organizationId,
    advisorId: req.body.advisorId || req.user._id,
  });
  res.status(201).json(apiResponse(true, 'Portfolio created', portfolio));
};

exports.getPortfolios = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.clientId) filter.clientId = req.query.clientId;
  if (req.query.advisorId) filter.advisorId = req.query.advisorId;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.type) filter.type = req.query.type;
  const [portfolios, total] = await Promise.all([
    Portfolio.find(filter)
      .populate('clientId', 'firstName lastName email clientId')
      .populate('advisorId', 'firstName lastName email')
      .sort(buildSortOptions(req.query))
      .skip(skip).limit(limit),
    Portfolio.countDocuments(filter),
  ]);
  res.json(paginatedResponse(portfolios, total, page, limit));
};

exports.getPortfolio = async (req, res) => {
  const portfolio = await Portfolio.findOne({ _id: req.params.id, organizationId: req.organizationId })
    .populate('clientId', 'firstName lastName email phone riskAppetite')
    .populate('advisorId', 'firstName lastName email');
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  res.json(apiResponse(true, 'Portfolio details', portfolio));
};

exports.updatePortfolio = async (req, res) => {
  const allowedFields = ['name', 'description', 'type', 'cashBalance', 'targetAllocation', 'benchmark', 'status', 'notes', 'tags'];
  const updates = {};
  allowedFields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
  const portfolio = await Portfolio.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    updates,
    { new: true, runValidators: true }
  );
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  res.json(apiResponse(true, 'Portfolio updated', portfolio));
};

exports.refreshPortfolio = async (req, res) => {
  const portfolio = await Portfolio.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  await recalculatePortfolio(portfolio._id);
  const updated = await Portfolio.findById(portfolio._id);
  res.json(apiResponse(true, 'Portfolio P&L refreshed', updated));
};

exports.getPortfolioHoldings = async (req, res) => {
  const portfolio = await Portfolio.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  const holdings = await Holding.find({ portfolioId: portfolio._id, isActive: true }).sort({ currentValue: -1 });
  res.json(apiResponse(true, 'Portfolio holdings', holdings));
};

exports.getPortfolioRisk = async (req, res) => {
  const risk = await getPortfolioRisk(req.params.id, req.organizationId);
  res.json(apiResponse(true, 'Portfolio risk analysis', risk));
};

exports.deletePortfolio = async (req, res) => {
  const portfolio = await Portfolio.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { status: 'closed' },
    { new: true }
  );
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  res.json(apiResponse(true, 'Portfolio closed'));
};
