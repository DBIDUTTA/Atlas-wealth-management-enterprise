// models/RiskAlert.js — Risk Alerts and Violations
const mongoose = require('mongoose');

const riskAlertSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  tradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trade' },
  type: {
    type: String,
    enum: ['concentration', 'sector_exposure', 'cash_insufficient', 'margin_breach', 'risk_limit', 'market_closed', 'restriction_violation', 'buying_power'],
    required: true,
  },
  severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'warning' },
  title: { type: String, required: true },
  description: { type: String, required: true },
  triggerValue: mongoose.Schema.Types.Mixed,
  threshold: mongoose.Schema.Types.Mixed,
  isResolved: { type: Boolean, default: false },
  resolvedAt: Date,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolutionNotes: String,
  isBlocking: { type: Boolean, default: false }, // Blocks trade
  overrideAllowed: { type: Boolean, default: true },
  overriddenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  overriddenAt: Date,
  overrideReason: String,
}, { timestamps: true });

riskAlertSchema.index({ organizationId: 1, isResolved: 1 });
riskAlertSchema.index({ portfolioId: 1 });

module.exports = mongoose.model('RiskAlert', riskAlertSchema);
