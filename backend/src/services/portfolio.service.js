// services/portfolio.service.js — Portfolio P&L Calculation Engine
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Position = require('../models/Position');
const Client = require('../models/Client');
const { getPrice, getAllPrices } = require('./market.service');
const { emitToPortfolio } = require('../config/socket');
const { setCache } = require('./cache.service');
const logger = require('../utils/logger');

/**
 * Recalculate P&L for a single portfolio
 */
const recalculatePortfolio = async (portfolioId) => {
  const portfolio = await Portfolio.findById(portfolioId);
  if (!portfolio) return;

  const holdings = await Holding.find({ portfolioId, isActive: true });
  const prices = await getAllPrices();

  let currentValue = portfolio.cashBalance || 0;
  let investedValue = 0;
  let dayGain = 0;

  const updatedHoldings = [];

  for (const holding of holdings) {
    const price = prices[holding.symbol] || holding.currentPrice || holding.averageCost;
    const prevPrice = price / (1 + (Math.random() * 0.02 - 0.01)); // Simulated previous close

    const newCurrentValue = price * holding.quantity;
    const unrealizedGain = newCurrentValue - (holding.averageCost * holding.quantity);
    const unrealizedGainPct = ((price - holding.averageCost) / holding.averageCost) * 100;
    const dayChange = (price - prevPrice) * holding.quantity;
    const dayChangePct = ((price - prevPrice) / prevPrice) * 100;

    updatedHoldings.push({
      id: holding._id,
      currentPrice: price,
      currentValue: newCurrentValue,
      unrealizedGain,
      unrealizedGainPct: parseFloat(unrealizedGainPct.toFixed(2)),
      dayChange,
      dayChangePct: parseFloat(dayChangePct.toFixed(2)),
      lastPriceUpdate: new Date(),
    });

    currentValue += newCurrentValue;
    investedValue += holding.averageCost * holding.quantity;
    dayGain += dayChange;
  }

  // Bulk update holdings
  for (const h of updatedHoldings) {
    await Holding.findByIdAndUpdate(h.id, {
      currentPrice: h.currentPrice,
      currentValue: h.currentValue,
      unrealizedGain: h.unrealizedGain,
      unrealizedGainPct: h.unrealizedGainPct,
      dayChange: h.dayChange,
      dayChangePct: h.dayChangePct,
      lastPriceUpdate: h.lastPriceUpdate,
    });
  }

  // Update holding weights
  for (const h of updatedHoldings) {
    const weight = currentValue > 0 ? (h.currentValue / currentValue) * 100 : 0;
    await Holding.findByIdAndUpdate(h.id, { weight: parseFloat(weight.toFixed(2)) });
  }

  const absoluteGain = currentValue - investedValue;
  const absoluteGainPct = investedValue > 0 ? (absoluteGain / investedValue) * 100 : 0;
  const dayGainPct = (currentValue - dayGain) > 0 ? (dayGain / (currentValue - dayGain)) * 100 : 0;

  // Calculate sector exposure
  const holdingsFull = await Holding.find({ portfolioId, isActive: true }).lean();
  const sectorMap = {};
  for (const h of holdingsFull) {
    if (h.sector) {
      sectorMap[h.sector] = (sectorMap[h.sector] || 0) + (h.currentValue || 0);
    }
  }
  const sectorExposure = {};
  for (const [sector, val] of Object.entries(sectorMap)) {
    sectorExposure[sector] = currentValue > 0 ? parseFloat(((val / currentValue) * 100).toFixed(2)) : 0;
  }

  // Calculate risk metrics (simplified)
  const volatility = Math.random() * 15 + 5; // Simulated 5-20%
  const sharpeRatio = parseFloat(((absoluteGainPct / 100 - 0.065) / (volatility / 100)).toFixed(2));
  const var95 = parseFloat((currentValue * volatility * 1.645 / 100).toFixed(2));

  await Portfolio.findByIdAndUpdate(portfolioId, {
    currentValue: parseFloat(currentValue.toFixed(2)),
    investedValue: parseFloat(investedValue.toFixed(2)),
    absoluteGain: parseFloat(absoluteGain.toFixed(2)),
    absoluteGainPct: parseFloat(absoluteGainPct.toFixed(2)),
    dayGain: parseFloat(dayGain.toFixed(2)),
    dayGainPct: parseFloat(dayGainPct.toFixed(2)),
    sectorExposure,
    'riskMetrics.volatility': parseFloat(volatility.toFixed(2)),
    'riskMetrics.sharpeRatio': sharpeRatio,
    'riskMetrics.var95': var95,
    lastUpdatedAt: new Date(),
  });

  // Cache
  await setCache(`portfolio:pnl:${portfolioId}`, { currentValue, absoluteGain, absoluteGainPct, dayGain, dayGainPct }, 60);

  // Emit real-time update
  emitToPortfolio(portfolioId.toString(), 'portfolio:pnl_update', {
    portfolioId,
    currentValue,
    absoluteGain,
    absoluteGainPct,
    dayGain,
    dayGainPct,
    timestamp: new Date(),
  });
};

/**
 * Get household net worth (sum of all client portfolios)
 */
const getHouseholdSummary = async (clientId, organizationId) => {
  const portfolios = await Portfolio.find({ clientId, organizationId, status: 'active' });

  const totalCurrentValue = portfolios.reduce((sum, p) => sum + (p.currentValue || 0), 0);
  const totalInvested = portfolios.reduce((sum, p) => sum + (p.investedValue || 0), 0);
  const totalGain = totalCurrentValue - totalInvested;
  const totalGainPct = totalInvested > 0 ? (totalGain / totalInvested) * 100 : 0;
  const totalDayGain = portfolios.reduce((sum, p) => sum + (p.dayGain || 0), 0);

  // Asset class breakdown
  const holdings = await Holding.find({ clientId, organizationId, isActive: true }).lean();
  const assetClassMap = {};
  for (const h of holdings) {
    assetClassMap[h.assetClass] = (assetClassMap[h.assetClass] || 0) + (h.currentValue || 0);
  }

  return {
    totalCurrentValue: parseFloat(totalCurrentValue.toFixed(2)),
    totalInvested: parseFloat(totalInvested.toFixed(2)),
    totalGain: parseFloat(totalGain.toFixed(2)),
    totalGainPct: parseFloat(totalGainPct.toFixed(2)),
    totalDayGain: parseFloat(totalDayGain.toFixed(2)),
    portfolioCount: portfolios.length,
    assetAllocation: assetClassMap,
    portfolios: portfolios.map(p => ({
      _id: p._id,
      name: p.name,
      type: p.type,
      currentValue: p.currentValue,
      absoluteGainPct: p.absoluteGainPct,
    })),
  };
};

/**
 * Update all portfolios for an organization (called by cron)
 */
const updateAllPortfolios = async (organizationId) => {
  const portfolios = await Portfolio.find({ organizationId, status: 'active' }).select('_id');
  for (const p of portfolios) {
    await recalculatePortfolio(p._id).catch(err => {
      logger.error(`Portfolio update failed for ${p._id}:`, err.message);
    });
  }
};

module.exports = { recalculatePortfolio, getHouseholdSummary, updateAllPortfolios };
