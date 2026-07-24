// routes/auth.routes.js
const express = require('express');
const router = express.Router();
const authCtrl = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimit');
const { audit } = require('../middleware/audit');

router.post('/register', authLimiter, authCtrl.register);
router.post('/login', authLimiter, authCtrl.login);
router.post('/refresh', authCtrl.refreshToken);
router.post('/logout', protect, authCtrl.logout);
router.get('/me', protect, authCtrl.me);
router.patch('/change-password', protect, audit('update', 'auth'), authCtrl.changePassword);

module.exports = router;
