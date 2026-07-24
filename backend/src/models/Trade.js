// models/Trade.js — OMS Trade Model
const mongoose = require('mongoose');
const { TRADE_STATUS, ORDER_TYPE, ORDER_SIDE, ASSET_CLASS } = require('../utils/constants');

const riskCheckResultSchema = new mongoose.Schema({
  check: String,
  passed: Boolean,
  message: String,
  value: mongoose.Schema.Types.Mixed,
  threshold: mongoose.Schema.Types.Mixed,
}, { _id: false });

const tradeSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio', required: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  tradeId: { type: String, unique: true },
  // Security
  symbol: { type: String, required: true, uppercase: true },
  name: String,
  exchange: { type: String, default: 'NSE' },
  assetClass: { type: String, enum: Object.values(ASSET_CLASS) },
  // Trade Details
  side: { type: String, enum: Object.values(ORDER_SIDE), required: true },
  orderType: { type: String, enum: Object.values(ORDER_TYPE), default: ORDER_TYPE.MARKET },
  quantity: { type: Number, required: true, min: 1 },
  limitPrice: Number,
  stopPrice: Number,
  estimatedPrice: { type: Number, required: true },
  executedPrice: Number,
  estimatedAmount: { type: Number, required: true },
  executedAmount: Number,
  currency: { type: String, default: 'INR' },
  // Workflow Status
  status: { type: String, enum: Object.values(TRADE_STATUS), default: TRADE_STATUS.DRAFT },
  // Approvals
  riskApproval: {
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'overridden'], default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    notes: String,
  },
  complianceApproval: {
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'skipped'], default: 'pending' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    notes: String,
  },
  managerApproval: {
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'not_required'], default: 'not_required' },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    notes: String,
  },
  // Risk checks
  preTradeChecks: [riskCheckResultSchema],
  riskScore: { type: Number, default: 0 },
  // Timeline
  submittedAt: Date,
  validatedAt: Date,
  approvedAt: Date,
  sentAt: Date,
  executedAt: Date,
  settledAt: Date,
  rejectedAt: Date,
  rejectionReason: String,
  cancelledAt: Date,
  cancellationReason: String,
  // Notes
  advisorNotes: String,
  // Fees
  brokerage: { type: Number, default: 0 },
  taxes: { type: Number, default: 0 },
  totalCharges: { type: Number, default: 0 },
  netAmount: Number,
  // External execution reference. In default paper mode this is a simulated broker order.
  brokerOrderId: String,
  brokerStatus: String,
  brokerResponse: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

tradeSchema.pre('save', async function (next) {
  if (!this.tradeId) {
    const count = await mongoose.model('Trade').countDocuments({ organizationId: this.organizationId });
    const orgCode = this.organizationId.toString().slice(-4).toUpperCase();
    this.tradeId = `TRD-${orgCode}-${String(count + 1).padStart(7, '0')}`;
  }
  next();
});

tradeSchema.index({ organizationId: 1, status: 1 });
tradeSchema.index({ portfolioId: 1, createdAt: -1 });
tradeSchema.index({ tradeId: 1 });
tradeSchema.index({ advisorId: 1 });

module.exports = mongoose.model('Trade', tradeSchema);
