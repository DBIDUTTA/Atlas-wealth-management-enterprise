// models/MarketData.js — Market Price Storage
const mongoose = require('mongoose');

const marketDataSchema = new mongoose.Schema({
  symbol: { type: String, required: true, uppercase: true, trim: true },
  name: String,
  exchange: { type: String, default: 'NSE' },
  assetClass: String,
  // Price Data
  currentPrice: { type: Number, required: true },
  previousClose: { type: Number },
  open: Number,
  high: Number,
  low: Number,
  volume: Number,
  // Change
  change: Number,
  changePct: Number,
  // 52-week
  week52High: Number,
  week52Low: Number,
  // Fundamentals
  marketCap: Number,
  pe: Number,
  pb: Number,
  eps: Number,
  dividendYield: Number,
  beta: Number,
  // Meta
  currency: { type: String, default: 'INR' },
  sector: String,
  country: { type: String, default: 'India' },
  lastUpdated: { type: Date, default: Date.now },
  source: { type: String, default: 'simulated' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

marketDataSchema.index({ symbol: 1 }, { unique: true });
marketDataSchema.index({ assetClass: 1 });
marketDataSchema.index({ lastUpdated: -1 });

module.exports = mongoose.model('MarketData', marketDataSchema);
