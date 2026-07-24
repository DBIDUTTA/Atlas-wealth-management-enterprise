const mongoose = require('mongoose');
const brokerConnectionSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client', required: true, index: true },
  broker: { type: String, enum: ['upstox'], required: true },
  mode: { type: String, enum: ['paper', 'upstox_live'], default: 'paper' },
  status: { type: String, enum: ['pending_consent', 'connected', 'expired', 'revoked'], default: 'pending_consent' },
  encryptedAccessToken: String,
  brokerUserId: String,
  consentedAt: Date,
  tokenExpiresAt: Date,
  oauthState: { type: String, unique: true, sparse: true },
}, { timestamps: true });
brokerConnectionSchema.index({ organizationId: 1, clientId: 1, broker: 1 }, { unique: true });
module.exports = mongoose.model('BrokerConnection', brokerConnectionSchema);
