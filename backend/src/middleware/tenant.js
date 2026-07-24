// middleware/tenant.js — Multi-Tenant Isolation Middleware
const Organization = require('../models/Organization');
const { errorResponse } = require('../utils/apiResponse');
const { ROLES } = require('../utils/constants');

/**
 * Enforce tenant isolation:
 * - Super admin bypasses
 * - All other users must belong to an active org
 * - Attaches org to req.organization
 */
const enforceTenant = async (req, res, next) => {
  try {
    const user = req.user;
    if (!user) return res.status(401).json(errorResponse('Unauthorized'));

    // Super admin can access everything
    if (user.role === ROLES.SUPER_ADMIN) {
      req.isSuperAdmin = true;
      return next();
    }

    if (!user.organizationId) {
      return res.status(403).json(errorResponse('No organization associated with this account'));
    }

    const org = await Organization.findById(user.organizationId);
    if (!org) {
      return res.status(403).json(errorResponse('Organization not found'));
    }

    if (org.status === 'suspended') {
      return res.status(403).json(errorResponse(`Organization suspended: ${org.suspendedReason || 'Contact support'}`));
    }

    if (org.status === 'inactive') {
      return res.status(403).json(errorResponse('Organization is inactive. Contact support.'));
    }

    req.organization = org;
    req.organizationId = org._id;

    // Inject tenant filter into query — prevents cross-tenant data access
    req.tenantFilter = { organizationId: org._id };

    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Validate that a resource belongs to the requester's org
 */
const validateTenantOwnership = (resourceOrgId, req) => {
  if (req.isSuperAdmin) return true;
  return resourceOrgId.toString() === req.organizationId.toString();
};

module.exports = { enforceTenant, validateTenantOwnership };
