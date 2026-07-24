// models/Notification.js — In-App Notifications
const mongoose = require('mongoose');
const { NOTIFICATION_TYPE } = require('../utils/constants');

const notificationSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  type: { type: String, enum: Object.values(NOTIFICATION_TYPE), required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  // Linked resources
  tradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trade' },
  portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' },
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  // State
  isRead: { type: Boolean, default: false },
  readAt: Date,
  priority: { type: String, enum: ['low', 'medium', 'high', 'urgent'], default: 'medium' },
  // Action
  actionUrl: String,
  actionLabel: String,
  // Metadata
  metadata: mongoose.Schema.Types.Mixed,
  expiresAt: Date,
}, { timestamps: true });

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
