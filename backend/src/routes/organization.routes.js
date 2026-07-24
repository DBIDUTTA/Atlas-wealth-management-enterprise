// routes/organization.routes.js
const express = require('express');
const router = express.Router();
const orgCtrl = require('../controllers/organization.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isOrgAdmin } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.get('/me', orgCtrl.getMyOrganization);
router.patch('/me', isOrgAdmin, audit('update', 'organization'), orgCtrl.updateOrganization);
router.get('/me/stats', orgCtrl.getStats);
router.post('/me/api-keys', isOrgAdmin, audit('create', 'api_key'), orgCtrl.generateApiKey);
router.get('/me/api-keys', isOrgAdmin, orgCtrl.listApiKeys);
router.delete('/me/api-keys/:keyId', isOrgAdmin, audit('delete', 'api_key'), orgCtrl.revokeApiKey);

module.exports = router;
