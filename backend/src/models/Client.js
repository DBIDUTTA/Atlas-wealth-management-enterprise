// models/Client.js — CRM Client Model
const mongoose = require('mongoose');
const { KYC_STATUS, RISK_LEVEL } = require('../utils/constants');

const familyMemberSchema = new mongoose.Schema({
  name: { type: String, required: true },
  relationship: { type: String, required: true },
  dateOfBirth: Date,
  email: String,
  phone: String,
  isNominee: { type: Boolean, default: false },
  sharePercentage: { type: Number, min: 0, max: 100 },
}, { _id: true, timestamps: true });

const meetingSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  type: { type: String, enum: ['in_person', 'video_call', 'phone', 'email'], default: 'in_person' },
  summary: String,
  actionItems: [String],
  attendees: [String],
  nextMeetingDate: Date,
}, { _id: true, timestamps: true });

const clientSchema = new mongoose.Schema({
  // Tenant isolation
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true,
  },
  // Assigned advisor
  advisorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Personal Info
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true },
  phone: { type: String, required: true },
  dateOfBirth: Date,
  gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'] },
  nationality: { type: String, default: 'Indian' },
  profilePicture: String,
  clientId: { type: String, unique: true }, // Auto-generated
  // Address
  address: {
    street: String,
    city: String,
    state: String,
    country: { type: String, default: 'India' },
    pincode: String,
  },
  // Financial Profile
  netWorth: { type: Number, default: 0 },
  annualIncome: { type: Number, default: 0 },
  liquidAssets: { type: Number, default: 0 },
  taxBracket: { type: String, enum: ['0%', '5%', '10%', '20%', '30%'] },
  taxStatus: { type: String, enum: ['individual', 'huf', 'nri', 'pio', 'corporate'], default: 'individual' },
  panNumber: String,
  aadharNumber: { type: String, select: false },
  // Investment Profile
  investmentGoal: {
    type: String,
    enum: ['wealth_creation', 'retirement', 'education', 'tax_saving', 'income', 'capital_preservation', 'other'],
  },
  riskAppetite: {
    type: String,
    enum: Object.values(RISK_LEVEL),
    default: RISK_LEVEL.MODERATE,
  },
  investmentHorizon: {
    type: String,
    enum: ['less_than_1yr', '1_3yr', '3_5yr', '5_10yr', 'more_than_10yr'],
  },
  preferredSectors: [String],
  investmentRestrictions: [String],
  // KYC & Compliance
  kycStatus: {
    type: String,
    enum: Object.values(KYC_STATUS),
    default: KYC_STATUS.PENDING,
  },
  kycVerifiedAt: Date,
  kycExpiresAt: Date,
  amlStatus: { type: String, enum: ['clear', 'pending', 'flagged'], default: 'pending' },
  isPEP: { type: Boolean, default: false }, // Politically Exposed Person
  // Family
  familyMembers: [familyMemberSchema],
  // Meetings
  meetingHistory: [meetingSchema],
  // Advisor notes
  advisorNotes: [{
    note: String,
    addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    addedAt: { type: Date, default: Date.now },
  }],
  // Status
  status: { type: String, enum: ['active', 'inactive', 'prospect', 'former'], default: 'active' },
  onboardedAt: { type: Date, default: Date.now },
  // Tags
  tags: [String],
  // Computed (updated by jobs)
  totalPortfolioValue: { type: Number, default: 0 },
  totalGainToday: { type: Number, default: 0 },
  overallReturn: { type: Number, default: 0 },
}, { timestamps: true });

// Auto-generate clientId
clientSchema.pre('save', async function (next) {
  if (!this.clientId) {
    const count = await mongoose.model('Client').countDocuments({ organizationId: this.organizationId });
    const orgCode = this.organizationId.toString().slice(-4).toUpperCase();
    this.clientId = `CLT-${orgCode}-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

clientSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

clientSchema.index({ organizationId: 1, status: 1 });
clientSchema.index({ organizationId: 1, advisorId: 1 });
clientSchema.index({ clientId: 1 });
clientSchema.index({ email: 1, organizationId: 1 });

module.exports = mongoose.model('Client', clientSchema);
