// utils/constants.js — Application-Wide Constants
module.exports = {
  // Roles
  ROLES: {
    SUPER_ADMIN: 'super_admin',
    ORG_ADMIN: 'org_admin',
    ADVISOR: 'advisor',
    MANAGER: 'manager',
    COMPLIANCE: 'compliance',
    CLIENT: 'client',
    VIEWER: 'viewer',
  },

  // Trade Statuses
  TRADE_STATUS: {
    DRAFT: 'draft',
    VALIDATED: 'validated',
    PENDING_APPROVAL: 'pending_approval',
    APPROVED: 'approved',
    SENT: 'sent',
    EXECUTED: 'executed',
    REJECTED: 'rejected',
    CANCELLED: 'cancelled',
    SETTLED: 'settled',
  },

  // Order Types
  ORDER_TYPE: {
    MARKET: 'market',
    LIMIT: 'limit',
    STOP: 'stop',
    STOP_LIMIT: 'stop_limit',
  },

  // Order Side
  ORDER_SIDE: {
    BUY: 'buy',
    SELL: 'sell',
  },

  // Asset Classes
  ASSET_CLASS: {
    EQUITY: 'equity',
    FIXED_INCOME: 'fixed_income',
    MUTUAL_FUND: 'mutual_fund',
    ETF: 'etf',
    COMMODITY: 'commodity',
    CRYPTO: 'crypto',
    CASH: 'cash',
    REAL_ESTATE: 'real_estate',
    INTERNATIONAL: 'international',
  },

  // Risk Levels
  RISK_LEVEL: {
    LOW: 'low',
    MODERATE: 'moderate',
    HIGH: 'high',
    VERY_HIGH: 'very_high',
  },

  // Compliance Rule Types
  COMPLIANCE_RULE_TYPE: {
    POSITION_LIMIT: 'position_limit',
    RESTRICTED_STOCK: 'trade_blackout',
    TRADE_BLACKOUT: 'trade_blackout',
    KYC_EXPIRED: 'kyc_expired',
    AML_PENDING: 'aml_pending',
    EXPOSURE_LIMIT: 'exposure_limit',
    MARGIN_BREACH: 'margin_breach',
    CONCENTRATION_LIMIT: 'concentration_limit',
  },

  // Alert Types
  ALERT_TYPE: {
    RISK: 'risk',
    COMPLIANCE: 'compliance',
    TRADE: 'trade',
    PRICE: 'price',
    MARGIN: 'margin',
    RESEARCH: 'research',
    SYSTEM: 'system',
  },

  // Notification Types
  NOTIFICATION_TYPE: {
    TRADE_FILLED: 'trade_filled',
    TRADE_REJECTED: 'trade_rejected',
    PRICE_ALERT: 'price_alert',
    RISK_ALERT: 'risk_alert',
    COMPLIANCE_VIOLATION: 'compliance_violation',
    RESEARCH_PUBLISHED: 'research_published',
    MARGIN_ALERT: 'margin_alert',
    PORTFOLIO_UPDATE: 'portfolio_update',
    SYSTEM: 'system',
  },

  // KYC Status
  KYC_STATUS: {
    PENDING: 'pending',
    IN_PROGRESS: 'in_progress',
    VERIFIED: 'verified',
    EXPIRED: 'expired',
    REJECTED: 'rejected',
  },

  // Proposal Status
  PROPOSAL_STATUS: {
    DRAFT: 'draft',
    PRESENTED: 'presented',
    APPROVED: 'approved',
    REJECTED: 'rejected',
    IMPLEMENTED: 'implemented',
  },

  // Workflow Steps
  WORKFLOW_STEP: {
    DRAFT: 'draft',
    RISK_CHECK: 'risk_check',
    COMPLIANCE_CHECK: 'compliance_check',
    MANAGER_APPROVAL: 'manager_approval',
    EXECUTION: 'execution',
    SETTLEMENT: 'settlement',
    COMPLETED: 'completed',
    REJECTED: 'rejected',
  },

  // Audit Actions
  AUDIT_ACTION: {
    LOGIN: 'login',
    LOGOUT: 'logout',
    CREATE: 'create',
    UPDATE: 'update',
    DELETE: 'delete',
    APPROVE: 'approve',
    REJECT: 'reject',
    OVERRIDE: 'override',
    DOWNLOAD: 'download',
    VIEW: 'view',
  },

  // Cache Keys
  CACHE_KEYS: {
    MARKET_PRICES: 'market:prices',
    PORTFOLIO_PNL: (id) => `portfolio:pnl:${id}`,
    CLIENT_LIST: (orgId) => `clients:${orgId}`,
    USER_SESSION: (userId) => `session:${userId}`,
    COMPLIANCE_RULES: (orgId) => `compliance:rules:${orgId}`,
  },

  // Pagination
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 20,
  MAX_LIMIT: 100,
};
