// controllers/client.controller.js
const Client = require('../models/Client');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate, buildSortOptions } = require('../utils/pagination');
const { deleteCachePattern } = require('../services/cache.service');
const { getHouseholdSummary } = require('../services/portfolio.service');
const { KYC_STATUS } = require('../utils/constants');

exports.createClient = async (req, res) => {
  const client = await Client.create({
    ...req.body,
    organizationId: req.organizationId,
    advisorId: req.body.advisorId || req.user._id,
  });
  await deleteCachePattern(`clients:${req.organizationId}*`);
  res.status(201).json(apiResponse(true, 'Client created successfully', client));
};

exports.getClients = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.advisorId) filter.advisorId = req.query.advisorId;
  if (req.query.kycStatus) filter.kycStatus = req.query.kycStatus;
  if (req.query.search) {
    filter.$or = [
      { firstName: { $regex: req.query.search, $options: 'i' } },
      { lastName: { $regex: req.query.search, $options: 'i' } },
      { email: { $regex: req.query.search, $options: 'i' } },
      { clientId: { $regex: req.query.search, $options: 'i' } },
    ];
  }
  const [clients, total] = await Promise.all([
    Client.find(filter)
      .populate('advisorId', 'firstName lastName email')
      .sort(buildSortOptions(req.query))
      .skip(skip).limit(limit),
    Client.countDocuments(filter),
  ]);
  res.json(paginatedResponse(clients, total, page, limit));
};

exports.getClient = async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, organizationId: req.organizationId })
    .populate('advisorId', 'firstName lastName email phone');
  if (!client) return res.status(404).json(errorResponse('Client not found'));
  res.json(apiResponse(true, 'Client details', client));
};

exports.updateClient = async (req, res) => {
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    req.body,
    { new: true, runValidators: true }
  ).populate('advisorId', 'firstName lastName email');
  if (!client) return res.status(404).json(errorResponse('Client not found'));
  await deleteCachePattern(`clients:${req.organizationId}*`);
  res.json(apiResponse(true, 'Client updated', client));
};

exports.deleteClient = async (req, res) => {
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { status: 'inactive' },
    { new: true }
  );
  if (!client) return res.status(404).json(errorResponse('Client not found'));
  res.json(apiResponse(true, 'Client deactivated'));
};

exports.getHouseholdSummary = async (req, res) => {
  const client = await Client.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!client) return res.status(404).json(errorResponse('Client not found'));
  const summary = await getHouseholdSummary(client._id, req.organizationId);
  res.json(apiResponse(true, 'Household portfolio summary', summary));
};

exports.updateKYC = async (req, res) => {
  const { kycStatus, kycExpiresAt } = req.body;
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    {
      kycStatus,
      kycExpiresAt,
      kycVerifiedAt: kycStatus === KYC_STATUS.VERIFIED ? new Date() : undefined,
    },
    { new: true }
  );
  if (!client) return res.status(404).json(errorResponse('Client not found'));
  res.json(apiResponse(true, 'KYC status updated', { kycStatus: client.kycStatus, kycVerifiedAt: client.kycVerifiedAt }));
};

exports.addMeeting = async (req, res) => {
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { $push: { meetingHistory: { ...req.body, addedBy: req.user._id } } },
    { new: true }
  );
  if (!client) return res.status(404).json(errorResponse('Client not found'));
  res.json(apiResponse(true, 'Meeting added', client.meetingHistory.slice(-1)[0]));
};

exports.addNote = async (req, res) => {
  const client = await Client.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { $push: { advisorNotes: { note: req.body.note, addedBy: req.user._id } } },
    { new: true }
  );
  if (!client) return res.status(404).json(errorResponse('Client not found'));
  res.json(apiResponse(true, 'Note added', client.advisorNotes.slice(-1)[0]));
};
