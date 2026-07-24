// controllers/user.controller.js
const User = require('../models/User');
const Client = require('../models/Client');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate, buildSortOptions } = require('../utils/pagination');
const { ROLES } = require('../utils/constants');
const { createAuditLog } = require('../services/audit.service');
const { AUDIT_ACTION } = require('../utils/constants');

exports.createUser = async (req, res) => {
  const { firstName, lastName, email, password, role, department, designation, phone, clientId } = req.body;
  // Org admin can't create super_admin
  if (role === ROLES.SUPER_ADMIN && req.user.role !== ROLES.SUPER_ADMIN) {
    return res.status(403).json(errorResponse('Cannot create super admin'));
  }
  let linkedClientId = clientId;
  if (role === ROLES.CLIENT && !linkedClientId) {
    const client = await Client.findOne({ organizationId: req.organizationId, email: email.toLowerCase() });
    if (client) linkedClientId = client._id;
  }
  const user = await User.create({
    firstName, lastName, email, password, role,
    organizationId: req.organizationId,
    clientId: linkedClientId || undefined,
    department, designation, phone,
    isEmailVerified: true,
  });
  await createAuditLog({
    organizationId: req.organizationId,
    userId: req.user._id,
    userEmail: req.user.email,
    userRole: req.user.role,
    action: AUDIT_ACTION.CREATE,
    resourceType: 'user',
    resourceId: user._id,
    resourceName: `${user.firstName} ${user.lastName}`,
    description: `Created user ${user.email} with role ${user.role}`,
    success: true,
  });
  res.status(201).json(apiResponse(true, 'User created successfully', {
    _id: user._id, firstName: user.firstName, lastName: user.lastName, email: user.email, role: user.role,
  }));
};

exports.getUsers = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.role) filter.role = req.query.role;
  if (req.query.isActive !== undefined) filter.isActive = req.query.isActive === 'true';
  const [users, total] = await Promise.all([
    User.find(filter).select('-password -refreshToken').sort(buildSortOptions(req.query)).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json(paginatedResponse(users, total, page, limit));
};

exports.getUser = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, organizationId: req.organizationId }).select('-password -refreshToken');
  if (!user) return res.status(404).json(errorResponse('User not found'));
  res.json(apiResponse(true, 'User details', user));
};

exports.updateUser = async (req, res) => {
  const allowedFields = ['firstName', 'lastName', 'phone', 'department', 'designation', 'bio', 'profilePicture', 'permissions', 'preferences'];
  const updates = {};
  allowedFields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
  const user = await User.findOneAndUpdate({ _id: req.params.id, organizationId: req.organizationId }, updates, { new: true }).select('-password -refreshToken');
  if (!user) return res.status(404).json(errorResponse('User not found'));
  res.json(apiResponse(true, 'User updated', user));
};

exports.toggleUserStatus = async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!user) return res.status(404).json(errorResponse('User not found'));
  user.isActive = !user.isActive;
  await user.save();
  res.json(apiResponse(true, `User ${user.isActive ? 'activated' : 'deactivated'}`, { isActive: user.isActive }));
};

exports.updateRole = async (req, res) => {
  const { role } = req.body;
  if (!Object.values(ROLES).includes(role)) return res.status(400).json(errorResponse('Invalid role'));
  const user = await User.findOneAndUpdate({ _id: req.params.id, organizationId: req.organizationId }, { role }, { new: true });
  if (!user) return res.status(404).json(errorResponse('User not found'));
  res.json(apiResponse(true, 'Role updated', { role: user.role }));
};
