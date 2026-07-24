// routes/compliance.routes.js
const express = require('express');
const router = express.Router();
const complianceCtrl = require('../controllers/compliance.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove, isOrgAdmin } = require('../middleware/rbac');
const { authorizeRoles } = require('../middleware/rbac');
const { ROLES } = require('../utils/constants');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

const isComplianceOrAdmin = authorizeRoles(ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN, ROLES.COMPLIANCE, ROLES.MANAGER);

router.post('/rules', isOrgAdmin, audit('create', 'compliance_rule'), complianceCtrl.createRule);
router.get('/rules', isAdvisorOrAbove, complianceCtrl.getRules);
router.patch('/rules/:id', isOrgAdmin, audit('update', 'compliance_rule'), complianceCtrl.updateRule);
router.delete('/rules/:id', isOrgAdmin, audit('delete', 'compliance_rule'), complianceCtrl.deleteRule);

router.get('/alerts', isAdvisorOrAbove, complianceCtrl.getAlerts);
router.patch('/alerts/:id/acknowledge', isComplianceOrAdmin, complianceCtrl.acknowledgeAlert);
router.patch('/alerts/:id/resolve', isComplianceOrAdmin, complianceCtrl.resolveAlert);
router.post('/scan', isComplianceOrAdmin, complianceCtrl.runScan);

module.exports = router;
