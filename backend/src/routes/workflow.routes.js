// routes/workflow.routes.js
const express = require('express');
const router = express.Router();
const workflowCtrl = require('../controllers/workflow.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');

router.use(protect, enforceTenant);

router.get('/', isAdvisorOrAbove, workflowCtrl.getWorkflows);
router.get('/trade/:tradeId', isAdvisorOrAbove, workflowCtrl.getWorkflow);

module.exports = router;
