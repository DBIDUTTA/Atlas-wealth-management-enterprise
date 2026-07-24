// routes/admin.routes.js
const express = require('express');
const router = express.Router();
const adminCtrl = require('../controllers/admin.controller');
const { protect } = require('../middleware/auth');
const { isSuperAdmin } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

// All admin routes require super_admin
router.use(protect, isSuperAdmin);

router.get('/organizations', adminCtrl.getAllOrganizations);
router.get('/organizations/:id', adminCtrl.getOrganization);
router.patch('/organizations/:id/suspend', audit('update', 'organization'), adminCtrl.suspendOrganization);
router.patch('/organizations/:id/activate', audit('update', 'organization'), adminCtrl.activateOrganization);
router.get('/stats', adminCtrl.getPlatformStats);
router.post('/seed-market-data', adminCtrl.seedMarketData);
router.post('/super-admin', adminCtrl.createSuperAdmin);

module.exports = router;
