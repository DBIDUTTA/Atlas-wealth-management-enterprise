// models/Report.js — Generated Reports
const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' },
  type: {
    type: String,
    enum: ['portfolio_report', 'tax_report', 'performance_report', 'client_statement', 'daily_pnl', 'advisor_summary', 'compliance_report', 'audit_report'],
    required: true,
  },
  title: { type: String, required: true },
  parameters: mongoose.Schema.Types.Mixed, // Date range, filters etc.
  status: { type: String, enum: ['queued', 'generating', 'completed', 'failed'], default: 'queued' },
  fileUrl: String,
  filename: String,
  fileSize: Number,
  generatedAt: Date,
  expiresAt: Date,
  errorMessage: String,
  downloadCount: { type: Number, default: 0 },
}, { timestamps: true });

reportSchema.index({ organizationId: 1, type: 1, createdAt: -1 });
reportSchema.index({ requestedBy: 1 });

module.exports = mongoose.model('Report', reportSchema);
