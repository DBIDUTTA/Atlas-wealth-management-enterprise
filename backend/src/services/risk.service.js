// services/risk.service.js — Pre-Trade Risk Engine
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Client = require('../models/Client');
const RiskAlert = require('../models/RiskAlert');
const { getPrice } = require('./market.service');
const { createNotification } = require('./notification.service');
const { NOTIFICATION_TYPE } = require('../utils/constants');
const logger = require('../utils/logger');

/**
 * Run all pre-trade risk checks
 * Returns: { passed: boolean, checks: RiskCheckResult[], blockingFailures: string[] }
 */
const runPreTradeChecks = async (trade, portfolio, organization) => {
  const checks = [];
  const blockingFailures = [];

  const tradeValue = trade.quantity * trade.estimatedPrice;
  const client = await Client.findById(portfolio.clientId);
  const holdings = await Holding.find({ portfolioId: portfolio._id, isActive: true }).lean();
  const currentPrice = await getPrice(trade.symbol);

  // 1. Cash / Buying Power Check (for buys)
  if (trade.side === 'buy') {
    const cashAvailable = portfolio.cashBalance || 0;
    const passed = cashAvailable >= tradeValue;
    const check = {
      check: 'buying_power',
      passed,
      message: passed
        ? `Sufficient cash: ₹${cashAvailable.toLocaleString()}`
        : `Insufficient cash. Required: ₹${tradeValue.toLocaleString()}, Available: ₹${cashAvailable.toLocaleString()}`,
      value: cashAvailable,
      threshold: tradeValue,
    };
    checks.push(check);
    if (!passed) blockingFailures.push(check.message);
  }

  // 2. Concentration Check — single stock > maxConcentrationPct
  {
    const maxConc = organization.settings?.maxConcentrationPct || 25;
    const existingHolding = holdings.find(h => h.symbol === trade.symbol);
    const existingValue = existingHolding ? existingHolding.currentValue : 0;
    const newValue = trade.side === 'buy' ? existingValue + tradeValue : existingValue - tradeValue;
    const newTotalValue = (portfolio.currentValue || 0) + (trade.side === 'buy' ? tradeValue : 0);
    const concentrationPct = newTotalValue > 0 ? (newValue / newTotalValue) * 100 : 0;
    const passed = concentrationPct <= maxConc;
    const check = {
      check: 'concentration',
      passed,
      message: passed
        ? `Concentration OK: ${concentrationPct.toFixed(1)}% (limit: ${maxConc}%)`
        : `Concentration breach: ${concentrationPct.toFixed(1)}% exceeds ${maxConc}% limit for ${trade.symbol}`,
      value: parseFloat(concentrationPct.toFixed(2)),
      threshold: maxConc,
    };
    checks.push(check);
    if (!passed) blockingFailures.push(check.message);
  }

  // 3. Sector Exposure Check
  {
    const MAX_SECTOR_EXPOSURE = 40;
    const sectorExposure = portfolio.sectorExposure || {};
    // Find sector of this symbol from holdings or market data
    const holding = holdings.find(h => h.symbol === trade.symbol);
    const sector = holding?.sector || 'Unknown';
    const currentSectorPct = sectorExposure[sector] || 0;
    const additionalPct = portfolio.currentValue > 0 ? (tradeValue / portfolio.currentValue) * 100 : 0;
    const projectedSectorPct = trade.side === 'buy' ? currentSectorPct + additionalPct : currentSectorPct - additionalPct;
    const passed = projectedSectorPct <= MAX_SECTOR_EXPOSURE;
    checks.push({
      check: 'sector_exposure',
      passed,
      message: passed
        ? `Sector exposure OK: ${sector} at ${projectedSectorPct.toFixed(1)}%`
        : `Sector exposure warning: ${sector} would reach ${projectedSectorPct.toFixed(1)}% (limit: ${MAX_SECTOR_EXPOSURE}%)`,
      value: parseFloat(projectedSectorPct.toFixed(2)),
      threshold: MAX_SECTOR_EXPOSURE,
    });
  }

  // 4. Client Restrictions Check
  {
    const restrictions = client?.investmentRestrictions || [];
    const passed = !restrictions.includes(trade.symbol);
    checks.push({
      check: 'client_restrictions',
      passed,
      message: passed
        ? 'No client restrictions for this security'
        : `Client has restricted trading in ${trade.symbol}`,
      value: trade.symbol,
      threshold: restrictions,
    });
    if (!passed) blockingFailures.push(`Client has restricted ${trade.symbol}`);
  }

  // 5. Market Hours Check
  {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const currentMinutes = hours * 60 + minutes;
    const marketOpen = 9 * 60 + 15;  // 9:15 AM
    const marketClose = 15 * 60 + 30; // 3:30 PM
    const isWeekend = now.getDay() === 0 || now.getDay() === 6;
    const isMarketHours = !isWeekend && currentMinutes >= marketOpen && currentMinutes <= marketClose;
    checks.push({
      check: 'market_hours',
      passed: isMarketHours,
      message: isMarketHours ? 'Market is open' : 'Market is currently closed (orders will be queued)',
      value: `${hours}:${minutes}`,
      threshold: '09:15 - 15:30 IST weekdays',
    });
  }

  // 6. Risk Limit Check — portfolio risk score
  {
    const maxRiskScore = 80;
    const portfolioRisk = portfolio.riskMetrics?.riskScore || 50;
    const passed = portfolioRisk <= maxRiskScore;
    checks.push({
      check: 'risk_limit',
      passed,
      message: passed
        ? `Portfolio risk score: ${portfolioRisk}/100`
        : `Portfolio risk score ${portfolioRisk} exceeds limit of ${maxRiskScore}`,
      value: portfolioRisk,
      threshold: maxRiskScore,
    });
  }

  // 7. Minimum trade value check
  {
    const MIN_TRADE = 100;
    const passed = tradeValue >= MIN_TRADE;
    checks.push({
      check: 'minimum_trade_value',
      passed,
      message: passed ? `Trade value ₹${tradeValue.toLocaleString()} meets minimum` : `Trade value too small (min: ₹${MIN_TRADE})`,
      value: tradeValue,
      threshold: MIN_TRADE,
    });
    if (!passed) blockingFailures.push(`Trade value below minimum`);
  }

  // Compute overall risk score
  const failedChecks = checks.filter(c => !c.passed).length;
  const riskScore = Math.min(100, failedChecks * 20 + (blockingFailures.length > 0 ? 50 : 0));

  // Create risk alerts for blocking failures
  for (const failure of blockingFailures) {
    await RiskAlert.create({
      organizationId: portfolio.organizationId,
      portfolioId: portfolio._id,
      clientId: portfolio.clientId,
      type: 'risk_limit',
      severity: 'critical',
      title: 'Pre-Trade Risk Check Failed',
      description: failure,
      isBlocking: true,
    }).catch(() => {});
  }

  return {
    passed: blockingFailures.length === 0,
    checks,
    blockingFailures,
    riskScore,
  };
};

/**
 * Get risk summary for a portfolio
 */
const getPortfolioRisk = async (portfolioId, organizationId) => {
  const portfolio = await Portfolio.findById(portfolioId);
  if (!portfolio) throw new Error('Portfolio not found');

  const holdings = await Holding.find({ portfolioId, isActive: true }).lean();
  const totalValue = portfolio.currentValue || 0;

  // Concentration analysis
  const concentrations = holdings
    .map(h => ({
      symbol: h.symbol,
      name: h.name,
      weight: h.weight || 0,
      value: h.currentValue || 0,
    }))
    .sort((a, b) => b.weight - a.weight);

  const top5Concentration = concentrations.slice(0, 5).reduce((sum, h) => sum + h.weight, 0);

  return {
    portfolio: {
      _id: portfolio._id,
      name: portfolio.name,
      currentValue: portfolio.currentValue,
    },
    riskMetrics: portfolio.riskMetrics,
    sectorExposure: portfolio.sectorExposure,
    concentrations,
    top5Concentration: parseFloat(top5Concentration.toFixed(2)),
    openAlerts: await RiskAlert.countDocuments({ portfolioId, isResolved: false }),
  };
};

module.exports = { runPreTradeChecks, getPortfolioRisk };
