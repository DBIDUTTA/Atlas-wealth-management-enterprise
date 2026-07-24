// routes/proposal.routes.js
const express = require('express');
const router = express.Router();
const proposalCtrl = require('../controllers/proposal.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, audit('create', 'proposal'), proposalCtrl.createProposal);
router.get('/', isAdvisorOrAbove, proposalCtrl.getProposals);
router.get('/:id', isAdvisorOrAbove, proposalCtrl.getProposal);
router.patch('/:id', isAdvisorOrAbove, audit('update', 'proposal'), proposalCtrl.updateProposal);
router.patch('/:id/status', isAdvisorOrAbove, audit('update', 'proposal'), proposalCtrl.updateStatus);

module.exports = router;
