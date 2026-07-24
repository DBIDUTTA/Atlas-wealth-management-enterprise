// models/ComplianceRule.js — Compliance Rules
const mongoose = require('mongoose');
const { COMPLIANCE_RULE_TYPE } = require('../utils/constants');

const complianceRuleSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  name: { type: String, required: true },
  description: String,
  type: { type: String, enum: Object.values(COMPLIANCE_RULE_TYPE), required: true },
  isActive: { type: Boolean, default: true },
  // Rule Parameters (flexible)
  parameters: {
    // For position_limit: { maxPositionPct: 10 }
    // For restricted_stock: { symbols: ['AAPL', 'MSFT'] }
    // For trade_blackout: { startDate, endDate, symbols: [] }
    // For exposure_limit: { sector: 'IT', maxPct: 30 }
    maxPositionPct: Number,
    symbols: [String],
    sectors: [String],
    startDate: Date,
    endDate: Date,
    maxExposurePct: Number,
    maxConcentrationPct: Number,
    kycExpiryDays: Number,
    marginThresholdPct: Number,
  },
  severity: { type: String, enum: ['info', 'warning', 'critical', 'blocking'], default: 'warning' },
  action: { type: String, enum: ['alert', 'block', 'require_approval'], default: 'alert' },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  appliesTo: { type: String, enum: ['all_portfolios', 'specific_clients', 'specific_portfolios'], default: 'all_portfolios' },
  targetClients: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Client' }],
  targetPortfolios: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' }],
}, { timestamps: true });

module.exports = mongoose.model('ComplianceRule', complianceRuleSchema);
