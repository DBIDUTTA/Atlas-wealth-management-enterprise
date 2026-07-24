// services/compliance.service.js — Compliance Rule Evaluation Engine
const ComplianceRule = require('../models/ComplianceRule');
const ComplianceAlert = require('../models/ComplianceAlert');
const Holding = require('../models/Holding');
const Client = require('../models/Client');
const Portfolio = require('../models/Portfolio');
const { createNotification } = require('./notification.service');
const { COMPLIANCE_RULE_TYPE, NOTIFICATION_TYPE } = require('../utils/constants');
const logger = require('../utils/logger');

/**
 * Check compliance rules against a trade before execution
 */
const checkTradeCompliance = async (trade, organizationId) => {
  const rules = await ComplianceRule.find({ organizationId, isActive: true });
  const violations = [];
  let isBlocked = false;

  for (const rule of rules) {
    let violated = false;
    let description = '';

    switch (rule.type) {
      case COMPLIANCE_RULE_TYPE.RESTRICTED_STOCK:
        if (rule.parameters?.symbols?.includes(trade.symbol)) {
          violated = true;
          description = `${trade.symbol} is on the restricted securities list`;
        }
        break;

      case COMPLIANCE_RULE_TYPE.TRADE_BLACKOUT:
        const now = new Date();
        const { startDate, endDate, symbols } = rule.parameters || {};
        const inBlackout = (!startDate || now >= new Date(startDate)) && (!endDate || now <= new Date(endDate));
        const symbolMatch = !symbols?.length || symbols.includes(trade.symbol);
        if (inBlackout && symbolMatch) {
          violated = true;
          description = `Trade blackout period is active (${rule.name})`;
        }
        break;

      case COMPLIANCE_RULE_TYPE.POSITION_LIMIT:
        // Checked at portfolio level by risk engine
        break;

      default:
        break;
    }

    if (violated) {
      violations.push({ rule, description });
      if (rule.action === 'block') isBlocked = true;

      await ComplianceAlert.create({
        organizationId,
        ruleId: rule._id,
        tradeId: trade._id,
        portfolioId: trade.portfolioId,
        clientId: trade.clientId,
        title: rule.name,
        description,
        severity: rule.severity,
      }).catch(() => {});
    }
  }

  return { violations, isBlocked };
};

/**
 * Run scheduled compliance scans across all portfolios of an org
 */
const runComplianceScan = async (organizationId) => {
  const rules = await ComplianceRule.find({ organizationId, isActive: true });
  const portfolios = await Portfolio.find({ organizationId, status: 'active' });
  const alerts = [];

  for (const portfolio of portfolios) {
    const holdings = await Holding.find({ portfolioId: portfolio._id, isActive: true });
    const client = await Client.findById(portfolio.clientId);

    for (const rule of rules) {
      switch (rule.type) {
        case COMPLIANCE_RULE_TYPE.KYC_EXPIRED:
          if (client?.kycStatus === 'expired' || (client?.kycExpiresAt && client.kycExpiresAt < new Date())) {
            alerts.push({
              organizationId,
              ruleId: rule._id,
              portfolioId: portfolio._id,
              clientId: portfolio.clientId,
              title: 'KYC Expired',
              description: `Client ${client.firstName} ${client.lastName}'s KYC has expired`,
              severity: 'critical',
            });
          }
          break;

        case COMPLIANCE_RULE_TYPE.CONCENTRATION_LIMIT:
          for (const holding of holdings) {
            const concentrationPct = portfolio.currentValue > 0 ? (holding.currentValue / portfolio.currentValue) * 100 : 0;
            const limit = rule.parameters?.maxConcentrationPct || 25;
            if (concentrationPct > limit) {
              alerts.push({
                organizationId,
                ruleId: rule._id,
                portfolioId: portfolio._id,
                clientId: portfolio.clientId,
                holdingId: holding._id,
                title: 'Concentration Limit Breached',
                description: `${holding.symbol} is ${concentrationPct.toFixed(1)}% of portfolio (limit: ${limit}%)`,
                severity: 'warning',
              });
            }
          }
          break;

        case COMPLIANCE_RULE_TYPE.EXPOSURE_LIMIT:
          const sectorExposure = portfolio.sectorExposure || {};
          const sectors = rule.parameters?.sectors || [];
          for (const sector of sectors) {
            const exposure = sectorExposure[sector] || 0;
            const limit = rule.parameters?.maxExposurePct || 40;
            if (exposure > limit) {
              alerts.push({
                organizationId,
                ruleId: rule._id,
                portfolioId: portfolio._id,
                clientId: portfolio.clientId,
                title: 'Sector Exposure Limit Breached',
                description: `${sector} sector exposure at ${exposure.toFixed(1)}% exceeds limit of ${limit}%`,
                severity: 'warning',
              });
            }
          }
          break;
      }
    }
  }

  if (alerts.length > 0) {
    await ComplianceAlert.insertMany(alerts).catch(() => {});
    logger.info(`Compliance scan: ${alerts.length} alerts generated for org ${organizationId}`);
  }

  return { alertsGenerated: alerts.length };
};

module.exports = { checkTradeCompliance, runComplianceScan };
