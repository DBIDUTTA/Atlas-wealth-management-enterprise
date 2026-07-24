// middleware/rbac.js — Role-Based Access Control
const { ROLES } = require('../utils/constants');
const { errorResponse } = require('../utils/apiResponse');

/**
 * authorizeRoles(...roles)
 * Returns middleware that allows only listed roles
 * Usage: router.get('/admin', protect, authorizeRoles('super_admin', 'org_admin'), handler)
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(errorResponse('Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json(
        errorResponse(`Access denied. Required role(s): ${roles.join(', ')}. Your role: ${req.user.role}`)
      );
    }
    next();
  };
};

/**
 * requirePermission(permission)
 * Fine-grained permission check
 */
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(errorResponse('Authentication required'));
    }
    // Super admin has all permissions
    if (req.user.role === ROLES.SUPER_ADMIN || req.user.role === ROLES.ORG_ADMIN) {
      return next();
    }
    if (!req.user.permissions || !req.user.permissions.includes(permission)) {
      return res.status(403).json(errorResponse(`Permission denied: ${permission} required`));
    }
    next();
  };
};

/**
 * isAdvisorOrAbove — commonly used middleware
 */
const isAdvisorOrAbove = authorizeRoles(
  ROLES.SUPER_ADMIN,
  ROLES.ORG_ADMIN,
  ROLES.MANAGER,
  ROLES.ADVISOR,
  ROLES.COMPLIANCE
);

const isManagerOrAbove = authorizeRoles(
  ROLES.SUPER_ADMIN,
  ROLES.ORG_ADMIN,
  ROLES.MANAGER
);

const isOrgAdmin = authorizeRoles(ROLES.SUPER_ADMIN, ROLES.ORG_ADMIN);

const isSuperAdmin = authorizeRoles(ROLES.SUPER_ADMIN);

module.exports = {
  authorizeRoles,
  requirePermission,
  isAdvisorOrAbove,
  isManagerOrAbove,
  isOrgAdmin,
  isSuperAdmin,
};
