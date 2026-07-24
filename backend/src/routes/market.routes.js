// routes/market.routes.js
const express = require('express');
const router = express.Router();
const marketCtrl = require('../controllers/market.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');

router.use(protect, enforceTenant);

router.get('/overview', isAdvisorOrAbove, marketCtrl.getMarketOverview);
router.get('/prices', isAdvisorOrAbove, marketCtrl.getPrices);
router.get('/prices/all', isAdvisorOrAbove, marketCtrl.getAllPrices);
router.get('/search', isAdvisorOrAbove, marketCtrl.searchSymbols);
router.get('/price/:symbol', isAdvisorOrAbove, marketCtrl.getPrice);

module.exports = router;
