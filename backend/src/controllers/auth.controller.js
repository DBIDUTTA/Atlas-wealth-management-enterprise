// controllers/auth.controller.js
const { registerOrganization, loginUser, refreshAccessToken, logoutUser, changePassword } = require('../services/auth.service');
const { apiResponse, errorResponse } = require('../utils/apiResponse');
const { createAuditLog } = require('../services/audit.service');
const { AUDIT_ACTION } = require('../utils/constants');

exports.register = async (req, res) => {
  const { orgName, orgType, contactEmail, adminFirstName, adminLastName, adminEmail, adminPassword } = req.body;
  const { org, admin, tokens } = await registerOrganization({ orgName, orgType, contactEmail, adminFirstName, adminLastName, adminEmail, adminPassword });
  res.status(201).json(apiResponse(true, 'Organization registered successfully', {
    organization: { _id: org._id, name: org.name, slug: org.slug, status: org.status },
    user: { _id: admin._id, firstName: admin.firstName, lastName: admin.lastName, email: admin.email, role: admin.role },
    tokens,
  }));
};

exports.login = async (req, res) => {
  const { email, password } = req.body;
  const { user, tokens } = await loginUser(email, password, req.ip, req.headers['user-agent']);
  res.json(apiResponse(true, 'Login successful', {
    user: {
      _id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      clientId: user.clientId,
      preferences: user.preferences,
    },
    tokens,
  }));
};

exports.refreshToken = async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json(errorResponse('Refresh token required'));
  const tokens = await refreshAccessToken(refreshToken);
  res.json(apiResponse(true, 'Token refreshed', { tokens }));
};

exports.logout = async (req, res) => {
  await logoutUser(req.user._id, req.user.organizationId, req.user.email);
  res.json(apiResponse(true, 'Logged out successfully'));
};

exports.me = async (req, res) => {
  const User = require('../models/User');
  const user = await User.findById(req.user._id).populate('organizationId', 'name slug settings subscription');
  res.json(apiResponse(true, 'User profile', user));
};

exports.changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  await changePassword(req.user._id, currentPassword, newPassword);
  await createAuditLog({
    organizationId: req.user.organizationId,
    userId: req.user._id,
    userEmail: req.user.email,
    userRole: req.user.role,
    action: AUDIT_ACTION.UPDATE,
    resourceType: 'user',
    resourceId: req.user._id,
    description: 'User changed their password',
    success: true,
  });
  res.json(apiResponse(true, 'Password changed successfully'));
};
