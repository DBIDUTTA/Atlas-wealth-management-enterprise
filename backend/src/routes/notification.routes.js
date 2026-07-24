// routes/notification.routes.js
const express = require('express');
const router = express.Router();
const notifCtrl = require('../controllers/notification.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');

router.use(protect, enforceTenant);

router.get('/', notifCtrl.getNotifications);
router.get('/unread-count', notifCtrl.getUnreadCount);
router.post('/mark-read', notifCtrl.markRead);
router.delete('/:id', notifCtrl.deleteNotification);

module.exports = router;
