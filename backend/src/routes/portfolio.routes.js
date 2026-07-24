// routes/portfolio.routes.js
const express = require('express');
const router = express.Router();
const portfolioCtrl = require('../controllers/portfolio.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove, isManagerOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, audit('create', 'portfolio'), portfolioCtrl.createPortfolio);
router.get('/', isAdvisorOrAbove, portfolioCtrl.getPortfolios);
router.get('/:id', isAdvisorOrAbove, portfolioCtrl.getPortfolio);
router.patch('/:id', isAdvisorOrAbove, audit('update', 'portfolio'), portfolioCtrl.updatePortfolio);
router.delete('/:id', isManagerOrAbove, audit('delete', 'portfolio'), portfolioCtrl.deletePortfolio);
router.post('/:id/refresh', isAdvisorOrAbove, portfolioCtrl.refreshPortfolio);
router.get('/:id/holdings', isAdvisorOrAbove, portfolioCtrl.getPortfolioHoldings);
router.get('/:id/risk', isAdvisorOrAbove, portfolioCtrl.getPortfolioRisk);

module.exports = router;
