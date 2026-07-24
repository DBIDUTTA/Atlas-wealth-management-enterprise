// routes/user.routes.js
const express = require('express');
const router = express.Router();
const userCtrl = require('../controllers/user.controller');
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isOrgAdmin, isManagerOrAbove } = require('../middleware/rbac');
const { audit } = require('../middleware/audit');

router.use(protect, enforceTenant);

router.post('/', isOrgAdmin, audit('create', 'user'), userCtrl.createUser);
router.get('/', isManagerOrAbove, userCtrl.getUsers);
router.get('/:id', userCtrl.getUser);
router.patch('/:id', audit('update', 'user'), userCtrl.updateUser);
router.patch('/:id/status', isOrgAdmin, audit('update', 'user'), userCtrl.toggleUserStatus);
router.patch('/:id/role', isOrgAdmin, audit('update', 'user'), userCtrl.updateRole);

module.exports = router;
