// models/Portfolio.js — Portfolio Model
const mongoose = require('mongoose');
const { ASSET_CLASS, RISK_LEVEL } = require('../utils/constants');

const allocationSchema = new mongoose.Schema({
  assetClass: { type: String, enum: Object.values(ASSET_CLASS) },
  targetPct: { type: Number, min: 0, max: 100 },
  actualPct: { type: Number, min: 0, max: 100, default: 0 },
}, { _id: false });

const portfolioSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
  advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, trim: true },
  description: String,
  portfolioId: { type: String, unique: true },
  type: {
    type: String,
    enum: ['equity', 'retirement', 'mutual_fund', 'international', 'gold', 'bonds', 'balanced', 'custom'],
    required: true,
  },
  currency: { type: String, default: 'INR' },
  // Valuation
  currentValue: { type: Number, default: 0 },
  investedValue: { type: Number, default: 0 },
  cashBalance: { type: Number, default: 0 },
  absoluteGain: { type: Number, default: 0 },
  absoluteGainPct: { type: Number, default: 0 },
  dayGain: { type: Number, default: 0 },
  dayGainPct: { type: Number, default: 0 },
  // Performance
  returns: {
    daily: { type: Number, default: 0 },
    weekly: { type: Number, default: 0 },
    monthly: { type: Number, default: 0 },
    quarterly: { type: Number, default: 0 },
    annual: { type: Number, default: 0 },
    inception: { type: Number, default: 0 },
  },
  // Risk Metrics
  riskMetrics: {
    beta: { type: Number, default: 1 },
    alpha: { type: Number, default: 0 },
    sharpeRatio: { type: Number, default: 0 },
    volatility: { type: Number, default: 0 },
    var95: { type: Number, default: 0 }, // Value at Risk (95% confidence)
    maxDrawdown: { type: Number, default: 0 },
    riskScore: { type: Number, min: 0, max: 100, default: 50 },
  },
  // Target Allocation
  targetAllocation: [allocationSchema],
  // Benchmark
  benchmark: { type: String, default: 'NIFTY50' },
  // Settings
  isHousehold: { type: Boolean, default: false },
  status: { type: String, enum: ['active', 'inactive', 'liquidating', 'closed'], default: 'active' },
  inceptionDate: { type: Date, default: Date.now },
  lastRebalancedAt: Date,
  lastUpdatedAt: Date,
  // Exposure
  sectorExposure: { type: Map, of: Number },
  countryExposure: { type: Map, of: Number },
  // Notes
  notes: String,
  tags: [String],
}, { timestamps: true });

portfolioSchema.pre('save', async function (next) {
  if (!this.portfolioId) {
    const count = await mongoose.model('Portfolio').countDocuments({ organizationId: this.organizationId });
    const orgCode = this.organizationId.toString().slice(-4).toUpperCase();
    this.portfolioId = `PF-${orgCode}-${String(count + 1).padStart(6, '0')}`;
  }
  next();
});

portfolioSchema.index({ organizationId: 1, clientId: 1 });
portfolioSchema.index({ portfolioId: 1 });
portfolioSchema.index({ advisorId: 1 });

module.exports = mongoose.model('Portfolio', portfolioSchema);
