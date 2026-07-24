// services/notification.service.js — Real-Time Notification Service
const Notification = require('../models/Notification');
const { emitToUser } = require('../config/socket');
const logger = require('../utils/logger');

/**
 * Create and emit a notification to a user
 */
const createNotification = async ({
  userId,
  organizationId,
  type,
  title,
  message,
  priority = 'medium',
  tradeId,
  portfolioId,
  clientId,
  actionUrl,
  actionLabel,
  metadata,
}) => {
  try {
    const notification = await Notification.create({
      userId,
      organizationId,
      type,
      title,
      message,
      priority,
      tradeId,
      portfolioId,
      clientId,
      actionUrl,
      actionLabel,
      metadata,
    });

    // Real-time push via WebSocket
    emitToUser(userId.toString(), 'notification:new', {
      _id: notification._id,
      type,
      title,
      message,
      priority,
      createdAt: notification.createdAt,
      actionUrl,
    });

    return notification;
  } catch (err) {
    logger.error('Notification creation failed:', err.message);
  }
};

/**
 * Mark notifications as read
 */
const markAsRead = async (userId, notificationIds) => {
  const filter = { userId };
  if (notificationIds && notificationIds.length > 0) {
    filter._id = { $in: notificationIds };
  }
  return Notification.updateMany(filter, { isRead: true, readAt: new Date() });
};

/**
 * Get unread count
 */
const getUnreadCount = async (userId) => {
  return Notification.countDocuments({ userId, isRead: false });
};

module.exports = { createNotification, markAsRead, getUnreadCount };
