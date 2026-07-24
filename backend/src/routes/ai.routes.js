// routes/ai.routes.js
const express = require('express');
const router = express.Router();
const aiCtrl = require('../controllers/ai.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');
const { heavyLimiter } = require('../middleware/rateLimit');

router.use(protect, enforceTenant);

// AI copilot ask endpoint with rate limiting
router.post('/ask', isAdvisorOrAbove, heavyLimiter, aiCtrl.ask);

module.exports = router;
