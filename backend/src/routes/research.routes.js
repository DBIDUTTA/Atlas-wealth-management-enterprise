// routes/research.routes.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const researchCtrl = require('../controllers/research.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/', isAdvisorOrAbove, audit('create', 'research_note'), researchCtrl.createNote);
router.get('/', isAdvisorOrAbove, researchCtrl.getNotes);
router.get('/:id', isAdvisorOrAbove, researchCtrl.getNote);
router.patch('/:id', isAdvisorOrAbove, audit('update', 'research_note'), researchCtrl.updateNote);
router.post('/:id/publish', isAdvisorOrAbove, audit('update', 'research_note'), researchCtrl.publishNote);
router.delete('/:id', isAdvisorOrAbove, audit('delete', 'research_note'), researchCtrl.deleteNote);

module.exports = router;
