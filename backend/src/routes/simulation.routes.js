// routes/simulation.routes.js
const express = require('express');
const router = express.Router();
const simCtrl = require('../controllers/simulation.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');
const { heavyLimiter } = require('../middleware/rateLimit');

router.use(protect, enforceTenant);

router.post('/trade', isAdvisorOrAbove, heavyLimiter, simCtrl.simulateTrade);
router.post('/proposal', isAdvisorOrAbove, heavyLimiter, simCtrl.simulateProposal);

module.exports = router;
