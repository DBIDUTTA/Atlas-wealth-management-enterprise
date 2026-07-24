// models/Proposal.js — Investment Proposal Builder
const mongoose = require('mongoose');
const { PROPOSAL_STATUS, ASSET_CLASS } = require('../utils/constants');

const allocationItemSchema = new mongoose.Schema({
  assetClass: { type: String, enum: Object.values(ASSET_CLASS), required: true },
  targetPct: { type: Number, required: true, min: 0, max: 100 },
  amount: Number,
  instruments: [{
    symbol: String,
    name: String,
    weight: Number,
  }],
}, { _id: false });

const proposalSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true },
  advisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  proposalId: { type: String, unique: true },
  title: { type: String, required: true },
  description: String,
  investmentAmount: { type: Number, required: true },
  currency: { type: String, default: 'INR' },
  // Proposed allocation
  allocation: [allocationItemSchema],
  // Simulation results
  projections: {
    expectedReturn: Number,
    expectedRisk: Number,
    volatility: Number,
    sharpeRatio: Number,
    diversificationScore: Number,
    projectedWealth1yr: Number,
    projectedWealth3yr: Number,
    projectedWealth5yr: Number,
    projectedWealth10yr: Number,
    var95: Number,
    maxDrawdown: Number,
    wealthCurve: [{ year: Number, value: Number }],
  },
  status: { type: String, enum: Object.values(PROPOSAL_STATUS), default: PROPOSAL_STATUS.DRAFT },
  presentedAt: Date,
  clientApprovedAt: Date,
  clientRejectedAt: Date,
  rejectionReason: String,
  implementedAt: Date,
  linkedPortfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' },
  notes: String,
  version: { type: Number, default: 1 },
}, { timestamps: true });

proposalSchema.pre('save', async function (next) {
  if (!this.proposalId) {
    const count = await mongoose.model('Proposal').countDocuments({ organizationId: this.organizationId });
    this.proposalId = `PROP-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

module.exports = mongoose.model('Proposal', proposalSchema);
