// routes/holding.routes.js
const express = require('express');
const router = express.Router();
const holdingCtrl = require('../controllers/holding.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove, isManagerOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, audit('create', 'holding'), holdingCtrl.addHolding);
router.patch('/:id', isAdvisorOrAbove, audit('update', 'holding'), holdingCtrl.updateHolding);
router.delete('/:id', isManagerOrAbove, audit('delete', 'holding'), holdingCtrl.removeHolding);

module.exports = router;
