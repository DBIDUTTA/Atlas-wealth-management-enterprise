// controllers/simulation.controller.js
const { simulateTrade, simulateProposal } = require('../services/simulation.service');
const { apiResponse, errorResponse } = require('../utils/apiResponse');

exports.simulateTrade = async (req, res) => {
  const { portfolioId, symbol, side, quantity, price, assetClass, sector } = req.body;
  if (!portfolioId || !symbol || !side || !quantity) {
    return res.status(400).json(errorResponse('portfolioId, symbol, side, and quantity are required'));
  }
  // Verify portfolio belongs to org
  const Portfolio = require('../models/Portfolio');
  const portfolio = await Portfolio.findOne({ _id: portfolioId, organizationId: req.organizationId });
  if (!portfolio) return res.status(404).json(errorResponse('Portfolio not found'));
  const result = await simulateTrade(portfolioId, { symbol, side, quantity, price, assetClass, sector });
  res.json(apiResponse(true, 'What-if simulation results', result));
};

exports.simulateProposal = async (req, res) => {
  const { investmentAmount, allocation } = req.body;
  if (!investmentAmount || !allocation || !allocation.length) {
    return res.status(400).json(errorResponse('investmentAmount and allocation are required'));
  }
  const allocationSum = allocation.reduce((sum, a) => sum + a.targetPct, 0);
  if (Math.abs(allocationSum - 100) > 0.1) {
    return res.status(400).json(errorResponse(`Allocation must sum to 100%. Current sum: ${allocationSum}%`));
  }
  const result = simulateProposal(investmentAmount, allocation);
  res.json(apiResponse(true, 'Proposal simulation results', result));
};
