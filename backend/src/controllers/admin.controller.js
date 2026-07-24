// controllers/admin.controller.js — Super Admin Portal
const Organization = require('../models/Organization');
const User = require('../models/User');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const { seedMarketData } = require('../services/market.service');

exports.getAllOrganizations = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    filter.$or = [
      { name: { $regex: req.query.search, $options: 'i' } },
      { contactEmail: { $regex: req.query.search, $options: 'i' } },
    ];
  }
  const [orgs, total] = await Promise.all([
    Organization.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Organization.countDocuments(filter),
  ]);
  res.json(paginatedResponse(orgs, total, page, limit));
};

exports.getOrganization = async (req, res) => {
  const org = await Organization.findById(req.params.id);
  if (!org) return res.status(404).json(errorResponse('Organization not found'));
  res.json(apiResponse(true, 'Organization', org));
};

exports.suspendOrganization = async (req, res) => {
  const org = await Organization.findByIdAndUpdate(
    req.params.id,
    { status: 'suspended', suspendedAt: new Date(), suspendedReason: req.body.reason },
    { new: true }
  );
  if (!org) return res.status(404).json(errorResponse('Organization not found'));
  res.json(apiResponse(true, 'Organization suspended', org));
};

exports.activateOrganization = async (req, res) => {
  const org = await Organization.findByIdAndUpdate(
    req.params.id,
    { status: 'active', $unset: { suspendedAt: 1, suspendedReason: 1 } },
    { new: true }
  );
  if (!org) return res.status(404).json(errorResponse('Organization not found'));
  res.json(apiResponse(true, 'Organization activated', org));
};

exports.getPlatformStats = async (req, res) => {
  const [totalOrgs, activeOrgs, totalUsers, totalClients, totalPortfolios, totalTrades] = await Promise.all([
    Organization.countDocuments({}),
    Organization.countDocuments({ status: 'active' }),
    User.countDocuments({}),
    require('../models/Client').countDocuments({}),
    require('../models/Portfolio').countDocuments({}),
    require('../models/Trade').countDocuments({}),
  ]);
  res.json(apiResponse(true, 'Platform statistics', { totalOrgs, activeOrgs, totalUsers, totalClients, totalPortfolios, totalTrades }));
};

exports.seedMarketData = async (req, res) => {
  await seedMarketData();
  res.json(apiResponse(true, 'Market data seeded successfully'));
};

exports.createSuperAdmin = async (req, res) => {
  const { firstName, lastName, email, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json(errorResponse('Email already exists'));
  const user = await User.create({ firstName, lastName, email, password, role: 'super_admin', isEmailVerified: true });
  res.status(201).json(apiResponse(true, 'Super admin created', { _id: user._id, email: user.email, role: user.role }));
};
