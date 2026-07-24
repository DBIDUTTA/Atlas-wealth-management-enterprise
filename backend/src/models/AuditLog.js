// models/AuditLog.js — Immutable Audit Trail
const mongoose = require('mongoose');
const { AUDIT_ACTION } = require('../utils/constants');

const auditLogSchema = new mongoose.Schema({
  // Tenant isolation
  organizationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Organization',
    index: true,
  },
  // Actor
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  userEmail: String,
  userRole: String,
  // Action
  action: {
    type: String,
    enum: Object.values(AUDIT_ACTION),
    required: true,
  },
  // Resource
  resourceType: {
    type: String,
    required: true,
    // e.g. 'trade', 'portfolio', 'client', 'compliance_rule'
  },
  resourceId: mongoose.Schema.Types.ObjectId,
  resourceName: String,
  // Details
  description: { type: String, required: true },
  metadata: { type: mongoose.Schema.Types.Mixed }, // Before/after state, extra context
  // Request info
  ipAddress: String,
  userAgent: String,
  method: String,
  endpoint: String,
  // Outcome
  success: { type: Boolean, default: true },
  errorMessage: String,
}, {
  timestamps: true,
  // Prevent updates to audit logs (immutable)
  strict: true,
});

// Prevent updates
auditLogSchema.pre(['updateOne', 'findOneAndUpdate', 'updateMany'], function () {
  throw new Error('Audit logs are immutable and cannot be modified');
});

auditLogSchema.index({ organizationId: 1, createdAt: -1 });
auditLogSchema.index({ userId: 1, createdAt: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1 });
auditLogSchema.index({ action: 1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
