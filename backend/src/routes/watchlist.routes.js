// routes/watchlist.routes.js
const express = require('express');
const router = express.Router();
const watchlistCtrl = require('../controllers/watchlist.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, watchlistCtrl.createWatchlist);
router.get('/', isAdvisorOrAbove, watchlistCtrl.getWatchlists);
router.get('/:id', isAdvisorOrAbove, watchlistCtrl.getWatchlist);
router.post('/:id/symbols', isAdvisorOrAbove, watchlistCtrl.addSymbol);
router.delete('/:id/symbols/:symbolId', isAdvisorOrAbove, watchlistCtrl.removeSymbol);
router.delete('/:id', isAdvisorOrAbove, watchlistCtrl.deleteWatchlist);

module.exports = router;
