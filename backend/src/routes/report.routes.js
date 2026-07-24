// routes/report.routes.js
const express = require('express');
const router = express.Router();
const reportCtrl = require('../controllers/report.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/generate', isAdvisorOrAbove, audit('create', 'report'), reportCtrl.generateReport);
router.get('/', isAdvisorOrAbove, reportCtrl.getReports);
router.get('/:id/download', isAdvisorOrAbove, audit('download', 'report'), reportCtrl.downloadReport);

module.exports = router;
