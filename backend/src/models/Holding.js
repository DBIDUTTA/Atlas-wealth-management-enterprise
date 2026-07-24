// models/Holding.js — Portfolio Holdings
const mongoose = require('mongoose');
const { ASSET_CLASS } = require('../utils/constants');

const holdingSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio', required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  // Security
  symbol: { type: String, required: true, uppercase: true, trim: true },
  name: { type: String, required: true },
  exchange: { type: String, enum: ['NSE', 'BSE', 'NYSE', 'NASDAQ', 'LSE', 'OTHER'], default: 'NSE' },
  isin: String,
  assetClass: { type: String, enum: Object.values(ASSET_CLASS), required: true },
  sector: String,
  country: { type: String, default: 'India' },
  // Position
  quantity: { type: Number, required: true, min: 0 },
  averageCost: { type: Number, required: true, min: 0 },
  // Current Market Value (updated by market data job)
  currentPrice: { type: Number, default: 0 },
  currentValue: { type: Number, default: 0 },
  // P&L
  unrealizedGain: { type: Number, default: 0 },
  unrealizedGainPct: { type: Number, default: 0 },
  dayChange: { type: Number, default: 0 },
  dayChangePct: { type: Number, default: 0 },
  // Weight in portfolio
  weight: { type: Number, default: 0 }, // % of total portfolio
  // Dividends
  dividendsReceived: { type: Number, default: 0 },
  // Dates
  firstPurchaseDate: Date,
  lastTransactionDate: Date,
  // Status
  isActive: { type: Boolean, default: true },
  lastPriceUpdate: Date,
}, { timestamps: true });

holdingSchema.index({ portfolioId: 1, symbol: 1 }, { unique: true });
holdingSchema.index({ organizationId: 1, symbol: 1 });

module.exports = mongoose.model('Holding', holdingSchema);
