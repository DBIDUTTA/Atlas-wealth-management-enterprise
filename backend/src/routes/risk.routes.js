// routes/risk.routes.js
const express = require('express');
const router = express.Router();
const riskCtrl = require('../controllers/risk.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove, isManagerOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.get('/alerts', isAdvisorOrAbove, riskCtrl.getAlerts);
router.patch('/alerts/:id/resolve', isAdvisorOrAbove, riskCtrl.resolveAlert);
router.patch('/alerts/:id/override', isManagerOrAbove, audit('override', 'risk_alert'), riskCtrl.overrideAlert);
router.post('/pre-trade-check', isAdvisorOrAbove, riskCtrl.runPreTradeCheck);
router.get('/portfolio/:portfolioId', isAdvisorOrAbove, riskCtrl.getPortfolioRiskSummary);

module.exports = router;
