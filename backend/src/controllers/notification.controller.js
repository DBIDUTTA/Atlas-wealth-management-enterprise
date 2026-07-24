// controllers/notification.controller.js
const Notification = require('../models/Notification');
const { markAsRead, getUnreadCount } = require('../services/notification.service');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');

exports.getNotifications = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { userId: req.user._id };
  if (req.query.isRead !== undefined) filter.isRead = req.query.isRead === 'true';
  if (req.query.type) filter.type = req.query.type;
  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    getUnreadCount(req.user._id),
  ]);
  res.json({ ...paginatedResponse(notifications, total, page, limit), unreadCount });
};

exports.markRead = async (req, res) => {
  const { ids } = req.body; // Optional array of notification IDs
  await markAsRead(req.user._id, ids);
  res.json(apiResponse(true, ids?.length ? `${ids.length} notification(s) marked as read` : 'All notifications marked as read'));
};

exports.deleteNotification = async (req, res) => {
  await Notification.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  res.json(apiResponse(true, 'Notification deleted'));
};

exports.getUnreadCount = async (req, res) => {
  const count = await getUnreadCount(req.user._id);
  res.json(apiResponse(true, 'Unread notification count', { count }));
};
