// routes/trade.routes.js
const express = require('express');
const router = express.Router();
const tradeCtrl = require('../controllers/trade.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove, isManagerOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, audit('create', 'trade'), tradeCtrl.submitTrade);
router.get('/', isAdvisorOrAbove, tradeCtrl.getTrades);
router.get('/stats', isManagerOrAbove, tradeCtrl.getTradeStats);
router.get('/:id', isAdvisorOrAbove, tradeCtrl.getTrade);
router.post('/:id/approve', isManagerOrAbove, audit('approve', 'trade'), tradeCtrl.approveTrade);
router.post('/:id/reject', isManagerOrAbove, audit('reject', 'trade'), tradeCtrl.rejectTrade);
router.post('/:id/cancel', isAdvisorOrAbove, audit('update', 'trade'), tradeCtrl.cancelTrade);

module.exports = router;
