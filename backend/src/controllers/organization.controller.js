// controllers/organization.controller.js
const Organization = require('../models/Organization');
const User = require('../models/User');
const ApiKey = require('../models/ApiKey');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate, buildSortOptions } = require('../utils/pagination');
const { deleteCache } = require('../services/cache.service');
const { createAuditLog } = require('../services/audit.service');
const { AUDIT_ACTION } = require('../utils/constants');

exports.getMyOrganization = async (req, res) => {
  const org = await Organization.findById(req.organizationId).populate('createdBy', 'firstName lastName email');
  res.json(apiResponse(true, 'Organization details', org));
};

exports.updateOrganization = async (req, res) => {
  const allowedFields = ['name', 'contactEmail', 'contactPhone', 'address', 'logo', 'website', 'settings'];
  const updates = {};
  allowedFields.forEach(f => { if (req.body[f] !== undefined) updates[f] = req.body[f]; });
  const org = await Organization.findByIdAndUpdate(req.organizationId, updates, { new: true, runValidators: true });
  await deleteCache(`org:${req.organizationId}`);
  res.json(apiResponse(true, 'Organization updated', org));
};

exports.getStats = async (req, res) => {
  const [totalAdvisors, totalClients, totalPortfolios] = await Promise.all([
    User.countDocuments({ organizationId: req.organizationId, isActive: true }),
    require('../models/Client').countDocuments({ organizationId: req.organizationId, status: 'active' }),
    require('../models/Portfolio').countDocuments({ organizationId: req.organizationId, status: 'active' }),
  ]);
  const org = await Organization.findByIdAndUpdate(
    req.organizationId,
    { $set: { 'stats.totalAdvisors': totalAdvisors, 'stats.totalClients': totalClients, 'stats.totalPortfolios': totalPortfolios } },
    { new: true }
  );
  res.json(apiResponse(true, 'Organization stats', org.stats));
};

exports.generateApiKey = async (req, res) => {
  const { name, scopes } = req.body;
  const { key, keyHash, keyPrefix } = ApiKey.generateKey ? ApiKey.schema.statics.generateKey() : require('crypto').randomBytes(20).toString('hex');
  // Use model static method
  const crypto = require('crypto');
  const rawKey = `awk_${crypto.randomBytes(32).toString('hex')}`;
  const hash = crypto.createHash('sha256').update(rawKey).digest('hex');
  const prefix = rawKey.slice(0, 12);
  const apiKey = await ApiKey.create({
    organizationId: req.organizationId,
    name,
    keyHash: hash,
    keyPrefix: prefix,
    scopes: scopes || [],
    createdBy: req.user._id,
  });
  // Only show full key once
  res.status(201).json(apiResponse(true, 'API key generated. Save it securely — it will not be shown again.', {
    _id: apiKey._id,
    name: apiKey.name,
    key: rawKey,
    keyPrefix: prefix,
    scopes: apiKey.scopes,
    createdAt: apiKey.createdAt,
  }));
};

exports.listApiKeys = async (req, res) => {
  const keys = await ApiKey.find({ organizationId: req.organizationId }).select('-keyHash');
  res.json(apiResponse(true, 'API keys', keys));
};

exports.revokeApiKey = async (req, res) => {
  await ApiKey.findOneAndUpdate({ _id: req.params.keyId, organizationId: req.organizationId }, { isActive: false });
  res.json(apiResponse(true, 'API key revoked'));
};
