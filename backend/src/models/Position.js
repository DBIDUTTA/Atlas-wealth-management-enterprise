// models/Position.js — Aggregated Positions across portfolios
const mongoose = require('mongoose');

const positionSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  symbol: { type: String, required: true, uppercase: true },
  name: String,
  totalQuantity: { type: Number, default: 0 },
  averageCost: { type: Number, default: 0 },
  totalInvested: { type: Number, default: 0 },
  currentPrice: { type: Number, default: 0 },
  currentValue: { type: Number, default: 0 },
  unrealizedGain: { type: Number, default: 0 },
  unrealizedGainPct: { type: Number, default: 0 },
  dayChange: { type: Number, default: 0 },
  // Breakdown by portfolio
  portfolioBreakdown: [{
    portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' },
    portfolioName: String,
    quantity: Number,
    value: Number,
  }],
  lastUpdated: { type: Date, default: Date.now },
}, { timestamps: true });

positionSchema.index({ organizationId: 1, clientId: 1, symbol: 1 }, { unique: true });

module.exports = mongoose.model('Position', positionSchema);
