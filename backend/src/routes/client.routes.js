// routes/client.routes.js
const express = require('express');
const router = express.Router();
const clientCtrl = require('../controllers/client.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove, isManagerOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, audit('create', 'client'), clientCtrl.createClient);
router.get('/', isAdvisorOrAbove, clientCtrl.getClients);
router.get('/:id', isAdvisorOrAbove, clientCtrl.getClient);
router.patch('/:id', isAdvisorOrAbove, audit('update', 'client'), clientCtrl.updateClient);
router.delete('/:id', isManagerOrAbove, audit('delete', 'client'), clientCtrl.deleteClient);
router.get('/:id/household', isAdvisorOrAbove, clientCtrl.getHouseholdSummary);
router.patch('/:id/kyc', isAdvisorOrAbove, audit('update', 'client'), clientCtrl.updateKYC);
router.post('/:id/meetings', isAdvisorOrAbove, clientCtrl.addMeeting);
router.post('/:id/notes', isAdvisorOrAbove, clientCtrl.addNote);

module.exports = router;
