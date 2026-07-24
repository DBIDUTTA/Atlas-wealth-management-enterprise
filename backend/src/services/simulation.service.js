// services/simulation.service.js — What-If Simulation Engine
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const { getPrice, getAllPrices } = require('./market.service');

/**
 * Simulate the impact of a trade WITHOUT executing it
 * Returns projected portfolio metrics
 */
const simulateTrade = async (portfolioId, tradeData) => {
  const portfolio = await Portfolio.findById(portfolioId);
  if (!portfolio) throw Object.assign(new Error('Portfolio not found'), { statusCode: 404 });

  const holdings = await Holding.find({ portfolioId, isActive: true }).lean();
  const prices = await getAllPrices();

  const { symbol, side, quantity } = tradeData;
  const executionPrice = prices[symbol] || tradeData.price || 0;
  const tradeValue = quantity * executionPrice;

  // Clone current holdings for simulation
  let simHoldings = holdings.map(h => ({ ...h }));
  let simCash = portfolio.cashBalance || 0;
  let simInvested = portfolio.investedValue || 0;
  let simValue = portfolio.currentValue || 0;

  if (side === 'buy') {
    if (simCash < tradeValue) {
      return {
        feasible: false,
        reason: `Insufficient cash. Need ₹${tradeValue.toLocaleString()}, have ₹${simCash.toLocaleString()}`,
      };
    }
    const existingIdx = simHoldings.findIndex(h => h.symbol === symbol);
    if (existingIdx >= 0) {
      const h = simHoldings[existingIdx];
      const newQty = h.quantity + quantity;
      const newAvgCost = ((h.averageCost * h.quantity) + (executionPrice * quantity)) / newQty;
      simHoldings[existingIdx] = { ...h, quantity: newQty, averageCost: newAvgCost, currentValue: newQty * (prices[symbol] || executionPrice) };
    } else {
      simHoldings.push({ symbol, name: symbol, quantity, averageCost: executionPrice, currentPrice: executionPrice, currentValue: tradeValue, assetClass: tradeData.assetClass || 'equity', sector: tradeData.sector || 'Unknown' });
    }
    simCash -= tradeValue;
    simInvested += tradeValue;
    simValue += tradeValue;
  } else {
    const existingIdx = simHoldings.findIndex(h => h.symbol === symbol);
    if (existingIdx < 0 || simHoldings[existingIdx].quantity < quantity) {
      return { feasible: false, reason: `Insufficient holdings of ${symbol} to sell ${quantity} shares` };
    }
    const h = simHoldings[existingIdx];
    const sellProceeds = quantity * (prices[symbol] || executionPrice);
    const newQty = h.quantity - quantity;
    if (newQty === 0) {
      simHoldings.splice(existingIdx, 1);
    } else {
      simHoldings[existingIdx] = { ...h, quantity: newQty, currentValue: newQty * (prices[symbol] || executionPrice) };
    }
    simCash += sellProceeds;
    simInvested -= h.averageCost * quantity;
    simValue -= (h.currentValue - sellProceeds);
  }

  // Recompute metrics
  const totalSimValue = simHoldings.reduce((s, h) => s + (h.currentValue || 0), 0) + simCash;
  const totalSimInvested = simHoldings.reduce((s, h) => s + (h.averageCost * h.quantity), 0);
  const simGain = totalSimValue - totalSimInvested;
  const simGainPct = totalSimInvested > 0 ? (simGain / totalSimInvested) * 100 : 0;

  // Asset allocation
  const assetAllocation = {};
  const sectorExposure = {};
  for (const h of simHoldings) {
    assetAllocation[h.assetClass] = (assetAllocation[h.assetClass] || 0) + h.currentValue;
    if (h.sector) sectorExposure[h.sector] = (sectorExposure[h.sector] || 0) + h.currentValue;
  }
  Object.keys(assetAllocation).forEach(k => { assetAllocation[k] = parseFloat(((assetAllocation[k] / totalSimValue) * 100).toFixed(2)); });
  Object.keys(sectorExposure).forEach(k => { sectorExposure[k] = parseFloat(((sectorExposure[k] / totalSimValue) * 100).toFixed(2)); });

  // Risk metrics (simplified)
  const weights = simHoldings.map(h => h.currentValue / totalSimValue);
  const betas = simHoldings.map(() => 1.0); // Simplified — all beta 1
  const portfolioBeta = weights.reduce((sum, w, i) => sum + w * betas[i], 0);
  const volatility = portfolioBeta * 15;
  const var95 = totalSimValue * (volatility / 100) * 1.645;
  const sharpeRatio = simGainPct > 0 ? (simGainPct / 100 - 0.065) / (volatility / 100) : 0;

  // Concentration
  const topHolding = simHoldings.sort((a, b) => b.currentValue - a.currentValue)[0];
  const maxConcentration = topHolding ? (topHolding.currentValue / totalSimValue) * 100 : 0;

  return {
    feasible: true,
    trade: { symbol, side, quantity, price: executionPrice, value: tradeValue },
    before: {
      currentValue: portfolio.currentValue,
      cashBalance: portfolio.cashBalance,
      holdingsCount: holdings.length,
    },
    after: {
      currentValue: parseFloat(totalSimValue.toFixed(2)),
      cashBalance: parseFloat(simCash.toFixed(2)),
      investedValue: parseFloat(totalSimInvested.toFixed(2)),
      totalGain: parseFloat(simGain.toFixed(2)),
      totalGainPct: parseFloat(simGainPct.toFixed(2)),
      holdingsCount: simHoldings.length,
    },
    riskMetrics: {
      portfolioBeta: parseFloat(portfolioBeta.toFixed(3)),
      volatility: parseFloat(volatility.toFixed(2)),
      var95: parseFloat(var95.toFixed(2)),
      sharpeRatio: parseFloat(sharpeRatio.toFixed(3)),
      maxConcentrationPct: parseFloat(maxConcentration.toFixed(2)),
    },
    assetAllocation,
    sectorExposure,
    topHoldings: simHoldings
      .sort((a, b) => b.currentValue - a.currentValue)
      .slice(0, 5)
      .map(h => ({ symbol: h.symbol, name: h.name, value: h.currentValue, weight: parseFloat(((h.currentValue / totalSimValue) * 100).toFixed(2)) })),
  };
};

/**
 * Simulate a new investment proposal allocation
 */
const simulateProposal = (investmentAmount, allocation) => {
  const RISK_PROFILES = {
    equity: { expectedReturn: 0.14, volatility: 0.22, beta: 1.2 },
    fixed_income: { expectedReturn: 0.08, volatility: 0.05, beta: 0.1 },
    mutual_fund: { expectedReturn: 0.12, volatility: 0.15, beta: 0.9 },
    etf: { expectedReturn: 0.11, volatility: 0.14, beta: 0.95 },
    commodity: { expectedReturn: 0.07, volatility: 0.18, beta: 0.3 },
    crypto: { expectedReturn: 0.25, volatility: 0.60, beta: 2.0 },
    cash: { expectedReturn: 0.065, volatility: 0.01, beta: 0 },
    real_estate: { expectedReturn: 0.10, volatility: 0.12, beta: 0.5 },
    international: { expectedReturn: 0.13, volatility: 0.20, beta: 1.1 },
  };

  let expectedReturn = 0;
  let portfolioVariance = 0;
  let portfolioBeta = 0;

  for (const item of allocation) {
    const weight = item.targetPct / 100;
    const profile = RISK_PROFILES[item.assetClass] || RISK_PROFILES.equity;
    expectedReturn += weight * profile.expectedReturn;
    portfolioVariance += (weight * profile.volatility) ** 2;
    portfolioBeta += weight * profile.beta;
  }

  const volatility = Math.sqrt(portfolioVariance) * 100;
  const riskFreeRate = 0.065;
  const sharpeRatio = volatility > 0 ? ((expectedReturn - riskFreeRate) / (volatility / 100)) : 0;
  const var95 = investmentAmount * (volatility / 100) * 1.645;
  const diversificationScore = Math.min(100, allocation.length * 12);

  const wealthCurve = [];
  for (let year = 0; year <= 10; year++) {
    wealthCurve.push({ year, value: parseFloat((investmentAmount * Math.pow(1 + expectedReturn, year)).toFixed(0)) });
  }

  return {
    expectedReturn: parseFloat((expectedReturn * 100).toFixed(2)),
    expectedRisk: parseFloat(volatility.toFixed(2)),
    volatility: parseFloat(volatility.toFixed(2)),
    sharpeRatio: parseFloat(sharpeRatio.toFixed(3)),
    diversificationScore,
    portfolioBeta: parseFloat(portfolioBeta.toFixed(3)),
    var95: parseFloat(var95.toFixed(2)),
    maxDrawdown: parseFloat((volatility * 2.5).toFixed(2)),
    projectedWealth1yr: parseFloat((investmentAmount * Math.pow(1 + expectedReturn, 1)).toFixed(0)),
    projectedWealth3yr: parseFloat((investmentAmount * Math.pow(1 + expectedReturn, 3)).toFixed(0)),
    projectedWealth5yr: parseFloat((investmentAmount * Math.pow(1 + expectedReturn, 5)).toFixed(0)),
    projectedWealth10yr: parseFloat((investmentAmount * Math.pow(1 + expectedReturn, 10)).toFixed(0)),
    wealthCurve,
  };
};

module.exports = { simulateTrade, simulateProposal };
