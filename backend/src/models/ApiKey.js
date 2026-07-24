// models/ApiKey.js — API Keys for tenant integrations
const mongoose = require('mongoose');
const crypto = require('crypto');

const apiKeySchema = new mongoose.Schema({
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    required: true,
    index: true,
  },
  name: { type: String, required: true },
  keyHash: { type: String, required: true, select: false },
  keyPrefix: { type: String, required: true }, // First 8 chars for display
  scopes: [{
    type: String,
    enum: ['read:portfolios', 'write:trades', 'read:market', 'read:clients', 'admin'],
  }],
  isActive: { type: Boolean, default: true },
  expiresAt: Date,
  lastUsedAt: Date,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

apiKeySchema.statics.generateKey = () => {
  const key = `awk_${crypto.randomBytes(32).toString('hex')}`;
  const keyHash = crypto.createHash('sha256').update(key).digest('hex');
  const keyPrefix = key.slice(0, 12);
  return { key, keyHash, keyPrefix };
};

module.exports = mongoose.model('ApiKey', apiKeySchema);
