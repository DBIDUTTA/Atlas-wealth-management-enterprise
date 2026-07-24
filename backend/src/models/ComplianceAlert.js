// models/ComplianceAlert.js — Compliance Violations
const mongoose = require('mongoose');

const complianceAlertSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  ruleId: { type: mongoose.Schema.Types.ObjectId, ref: 'ComplianceRule', required: true },
  portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  tradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trade' },
  holdingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Holding' },
  title: { type: String, required: true },
  description: { type: String, required: true },
  severity: { type: String, enum: ['info', 'warning', 'critical', 'blocking'], default: 'warning' },
  status: { type: String, enum: ['open', 'acknowledged', 'resolved', 'escalated', 'waived'], default: 'open' },
  actionTaken: String,
  acknowledgedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  acknowledgedAt: Date,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  resolvedAt: Date,
  escalatedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  escalatedAt: Date,
  waivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  waiveReason: String,
  detectedAt: { type: Date, default: Date.now },
  metadata: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

complianceAlertSchema.index({ organizationId: 1, status: 1 });
complianceAlertSchema.index({ portfolioId: 1 });

module.exports = mongoose.model('ComplianceAlert', complianceAlertSchema);
