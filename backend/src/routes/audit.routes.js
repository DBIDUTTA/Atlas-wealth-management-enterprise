// routes/audit.routes.js
const express = require('express');
const router = express.Router();
const auditCtrl = require('../controllers/audit.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isOrgAdmin, isAdvisorOrAbove } = require('../middleware/rbac');

router.use(protect, enforceTenant);

// Org admin can see all org logs; advisors can see their own
router.get('/', isAdvisorOrAbove, auditCtrl.getAuditLogs);

module.exports = router;
