// controllers/holding.controller.js
const Holding = require('../models/Holding');
const Portfolio = require('../models/Portfolio');
const { apiResponse, errorResponse } = require('../utils/apiResponse');
const { recalculatePortfolio } = require('../services/portfolio.service');

exports.addHolding = async (req, res) => {
  const portfolio = await Portfolio.findOne({ _id: req.body.portfolioId, organizationId: req.organizationId });
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  // Check if holding already exists
  const existing = await Holding.findOne({ portfolioId: portfolio._id, symbol: req.body.symbol.toUpperCase() });
  if (existing) {
    // Update existing holding (average down/up)
    const totalQty = existing.quantity + req.body.quantity;
    const newAvgCost = ((existing.averageCost * existing.quantity) + (req.body.averageCost * req.body.quantity)) / totalQty;
    const updated = await Holding.findByIdAndUpdate(existing._id, { quantity: totalQty, averageCost: parseFloat(newAvgCost.toFixed(2)), isActive: true, lastTransactionDate: new Date() }, { new: true });
    await recalculatePortfolio(portfolio._id);
    return res.json(apiResponse(true, 'Holding updated (averaged)', updated));
  }
  const holding = await Holding.create({
    ...req.body,
    symbol: req.body.symbol.toUpperCase(),
    organizationId: req.organizationId,
    clientId: portfolio.clientId,
    firstPurchaseDate: req.body.firstPurchaseDate || new Date(),
    lastTransactionDate: new Date(),
  });
  await recalculatePortfolio(portfolio._id);
  res.status(201).json(apiResponse(true, 'Holding added', holding));
};

exports.updateHolding = async (req, res) => {
  const holding = await Holding.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!holding) return res.status(404).json(errorResponse('Holding not found'));
  const allowedFields = ['quantity', 'averageCost', 'notes'];
  const updates = {};
  allowedFields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
  const updated = await Holding.findByIdAndUpdate(holding._id, updates, { new: true });
  await recalculatePortfolio(holding.portfolioId);
  res.json(apiResponse(true, 'Holding updated', updated));
};

exports.removeHolding = async (req, res) => {
  const holding = await Holding.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { isActive: false, quantity: 0 },
    { new: true }
  );
  if (!holding) return res.status(404).json(errorResponse('Holding not found'));
  await recalculatePortfolio(holding.portfolioId);
  res.json(apiResponse(true, 'Holding removed'));
};
