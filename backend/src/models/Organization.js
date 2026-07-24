// models/Organization.js — Multi-Tenant Organization (Tenant) Model
const mongoose = require('mongoose');

const subscriptionPlanSchema = new mongoose.Schema({
  name: { type: String, enum: ['starter', 'professional', 'enterprise'], default: 'starter' },
  maxAdvisors: { type: Number, default: 5 },
  maxClients: { type: Number, default: 100 },
  maxPortfolios: { type: Number, default: 500 },
  features: [{ type: String }],
  billingCycle: { type: String, enum: ['monthly', 'annual'], default: 'monthly' },
  price: { type: Number, default: 0 },
  nextBillingDate: Date,
}, { _id: false });

const organizationSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Organization name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  slug: {
    type: String,
    unique: true,
    lowercase: true,
    trim: true,
  },
  type: {
    type: String,
    enum: ['wealth_management', 'investment_bank', 'family_office', 'hedge_fund', 'brokerage', 'other'],
    default: 'wealth_management',
  },
  status: {
    type: String,
    enum: ['active', 'suspended', 'trial', 'inactive'],
    default: 'trial',
  },
  contactEmail: {
    type: String,
    required: [true, 'Contact email is required'],
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
  },
  contactPhone: String,
  address: {
    street: String,
    city: String,
    state: String,
    country: { type: String, default: 'India' },
    pincode: String,
  },
  logo: String,
  website: String,
  subscription: { type: subscriptionPlanSchema, default: () => ({}) },
  settings: {
    currency: { type: String, default: 'INR' },
    timezone: { type: String, default: 'Asia/Kolkata' },
    tradingHoursStart: { type: String, default: '09:15' },
    tradingHoursEnd: { type: String, default: '15:30' },
    requireDualApproval: { type: Boolean, default: false },
    tradeApprovalThreshold: { type: Number, default: 100000 },
    maxConcentrationPct: { type: Number, default: 25 },
    enableAI: { type: Boolean, default: true },
  },
  stats: {
    totalAdvisors: { type: Number, default: 0 },
    totalClients: { type: Number, default: 0 },
    totalPortfolios: { type: Number, default: 0 },
    totalAUM: { type: Number, default: 0 },
  },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  suspendedAt: Date,
  suspendedReason: String,
}, { timestamps: true });

// Auto-generate slug from name
organizationSchema.pre('save', function (next) {
  if (this.isModified('name')) {
    this.slug = this.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }
  next();
});

organizationSchema.index({ slug: 1 });
organizationSchema.index({ status: 1 });
organizationSchema.index({ contactEmail: 1 });

module.exports = mongoose.model('Organization', organizationSchema);
