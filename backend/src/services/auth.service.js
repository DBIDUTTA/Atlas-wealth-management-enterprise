// services/auth.service.js — JWT & Authentication Service
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const Organization = require('../models/Organization');
const { getRedis } = require('../config/redis');
const { createAuditLog } = require('./audit.service');
const { AUDIT_ACTION, ROLES } = require('../utils/constants');
const logger = require('../utils/logger');

/**
 * Generate access + refresh token pair
 */
const generateTokens = (user) => {
  const payload = {
    id: user._id,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId,
    clientId: user.clientId,
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '15m',
  });

  const refreshToken = jwt.sign(
    { id: user._id },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '7d' }
  );

  return { accessToken, refreshToken };
};

/**
 * Verify access token
 */
const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

/**
 * Verify refresh token
 */
const verifyRefreshToken = (token) => {
  return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
};

/**
 * Register a new organization and its first admin user
 */
const registerOrganization = async ({ orgName, orgType, contactEmail, adminFirstName, adminLastName, adminEmail, adminPassword }) => {
  // Check if org email already exists
  const existingOrg = await Organization.findOne({ contactEmail });
  if (existingOrg) throw new Error('An organization with this email already exists');

  const existingUser = await User.findOne({ email: adminEmail });
  if (existingUser) throw new Error('A user with this email already exists');

  // Create organization
  const org = await Organization.create({
    name: orgName,
    type: orgType || 'wealth_management',
    contactEmail,
    status: 'trial',
  });

  // Create org admin
  const admin = await User.create({
    firstName: adminFirstName,
    lastName: adminLastName,
    email: adminEmail,
    password: adminPassword,
    role: ROLES.ORG_ADMIN,
    organizationId: org._id,
    isEmailVerified: true,
  });

  org.createdBy = admin._id;
  org.stats.totalAdvisors = 1;
  await org.save();

  const tokens = generateTokens(admin);
  admin.refreshToken = tokens.refreshToken;
  await admin.save({ validateBeforeSave: false });

  return { org, admin, tokens };
};

/**
 * Login user
 */
const loginUser = async (email, password, ipAddress, userAgent) => {
  const user = await User.findOne({ email }).select('+password +refreshToken');

  if (!user) throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });

  if (user.isLocked()) {
    throw Object.assign(new Error('Account temporarily locked. Try again in 30 minutes.'), { statusCode: 423 });
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    user.failedLoginAttempts += 1;
    if (user.failedLoginAttempts >= 5) {
      user.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
    }
    await user.save({ validateBeforeSave: false });
    throw Object.assign(new Error('Invalid email or password'), { statusCode: 401 });
  }

  if (!user.isActive) {
    throw Object.assign(new Error('Account deactivated. Contact administrator.'), { statusCode: 403 });
  }

  // Reset failed attempts
  user.failedLoginAttempts = 0;
  user.lockUntil = undefined;
  user.lastLogin = new Date();
  user.loginCount += 1;

  const tokens = generateTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save({ validateBeforeSave: false });

  // Cache session in Redis
  const redis = getRedis();
  if (redis) {
    await redis.setex(`session:${user._id}`, 7 * 24 * 3600, JSON.stringify({
      userId: user._id,
      role: user.role,
      organizationId: user.organizationId,
    }));
  }

  // Audit log
  await createAuditLog({
    organizationId: user.organizationId,
    userId: user._id,
    userEmail: user.email,
    userRole: user.role,
    action: AUDIT_ACTION.LOGIN,
    resourceType: 'auth',
    description: `User ${user.email} logged in`,
    ipAddress,
    userAgent,
    success: true,
  });

  return { user, tokens };
};

/**
 * Refresh access token using refresh token
 */
const refreshAccessToken = async (refreshToken) => {
  const decoded = verifyRefreshToken(refreshToken);
  const user = await User.findById(decoded.id).select('+refreshToken');

  if (!user || user.refreshToken !== refreshToken) {
    throw Object.assign(new Error('Invalid refresh token'), { statusCode: 401 });
  }

  const tokens = generateTokens(user);
  user.refreshToken = tokens.refreshToken;
  await user.save({ validateBeforeSave: false });

  return tokens;
};

/**
 * Logout user
 */
const logoutUser = async (userId, orgId, email) => {
  await User.findByIdAndUpdate(userId, { $unset: { refreshToken: 1 } });

  const redis = getRedis();
  if (redis) await redis.del(`session:${userId}`);

  await createAuditLog({
    organizationId: orgId,
    userId,
    userEmail: email,
    action: AUDIT_ACTION.LOGOUT,
    resourceType: 'auth',
    description: `User ${email} logged out`,
    success: true,
  });
};

/**
 * Change password
 */
const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findById(userId).select('+password');
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) throw Object.assign(new Error('Current password is incorrect'), { statusCode: 400 });
  user.password = newPassword;
  await user.save();
};

module.exports = {
  generateTokens,
  verifyToken,
  verifyRefreshToken,
  registerOrganization,
  loginUser,
  refreshAccessToken,
  logoutUser,
  changePassword,
};
