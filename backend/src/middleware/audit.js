// middleware/audit.js — Automatic Audit Log Middleware
const { createAuditLog } = require('../services/audit.service');
const { AUDIT_ACTION } = require('../utils/constants');

/**
 * auditMiddleware(action, resourceType)
 * Auto-logs HTTP mutations (POST/PUT/PATCH/DELETE) to audit trail
 * Usage: router.post('/', protect, audit('create', 'client'), handler)
 */
const audit = (action, resourceType) => {
  return async (req, res, next) => {
    // Store original json method to intercept response
    const originalJson = res.json.bind(res);

    res.json = function (body) {
      // Log after response is formed
      if (req.user && body?.success) {
        const resourceId = body?.data?._id || body?.data?.id || req.params?.id;
        const resourceName = body?.data?.name || body?.data?.title || body?.data?.tradeId || body?.data?.clientId;

        setImmediate(() => {
          createAuditLog({
            organizationId: req.organizationId || req.user?.organizationId,
            userId: req.user._id,
            userEmail: req.user.email,
            userRole: req.user.role,
            action: action || mapMethodToAction(req.method),
            resourceType,
            resourceId,
            resourceName,
            description: `${req.user.email} performed ${action || req.method} on ${resourceType}`,
            metadata: {
              body: sanitizeBody(req.body),
              params: req.params,
              query: req.query,
            },
            ipAddress: req.ip || req.connection?.remoteAddress,
            userAgent: req.headers['user-agent'],
            method: req.method,
            endpoint: req.originalUrl,
            success: true,
          }).catch(() => {}); // Non-blocking
        });
      }
      return originalJson(body);
    };

    next();
  };
};

const mapMethodToAction = (method) => {
  const map = {
    POST: AUDIT_ACTION.CREATE,
    PUT: AUDIT_ACTION.UPDATE,
    PATCH: AUDIT_ACTION.UPDATE,
    DELETE: AUDIT_ACTION.DELETE,
    GET: AUDIT_ACTION.VIEW,
  };
  return map[method] || AUDIT_ACTION.CREATE;
};

// Remove sensitive fields from audit body
const sanitizeBody = (body) => {
  if (!body) return null;
  const { password, passwordConfirm, aadharNumber, panNumber, ...safe } = body;
  return safe;
};

module.exports = { audit };
