// controllers/proposal.controller.js
const Proposal = require('../models/Proposal');
const { simulateProposal } = require('../services/simulation.service');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const { PROPOSAL_STATUS } = require('../utils/constants');

exports.createProposal = async (req, res) => {
  // Auto-run simulation
  const projections = req.body.allocation && req.body.investmentAmount
    ? simulateProposal(req.body.investmentAmount, req.body.allocation)
    : {};
  const proposal = await Proposal.create({
    ...req.body,
    organizationId: req.organizationId,
    advisorId: req.user._id,
    projections,
  });
  res.status(201).json(apiResponse(true, 'Investment proposal created', proposal));
};

exports.getProposals = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.clientId) filter.clientId = req.query.clientId;
  if (req.query.status) filter.status = req.query.status;
  const [proposals, total] = await Promise.all([
    Proposal.find(filter)
      .populate('clientId', 'firstName lastName clientId')
      .populate('advisorId', 'firstName lastName')
      .sort({ createdAt: -1 }).skip(skip).limit(limit),
    Proposal.countDocuments(filter),
  ]);
  res.json(paginatedResponse(proposals, total, page, limit));
};

exports.getProposal = async (req, res) => {
  const proposal = await Proposal.findOne({ _id: req.params.id, organizationId: req.organizationId })
    .populate('clientId', 'firstName lastName email')
    .populate('advisorId', 'firstName lastName email');
  if (!proposal) return res.status(404).json(errorResponse('Proposal not found'));
  res.json(apiResponse(true, 'Proposal details', proposal));
};

exports.updateProposal = async (req, res) => {
  let updates = { ...req.body };
  if (req.body.allocation && req.body.investmentAmount) {
    updates.projections = simulateProposal(req.body.investmentAmount, req.body.allocation);
  }
  const proposal = await Proposal.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    updates,
    { new: true, runValidators: true }
  );
  if (!proposal) return res.status(404).json(errorResponse('Proposal not found'));
  res.json(apiResponse(true, 'Proposal updated', proposal));
};

exports.updateStatus = async (req, res) => {
  const { status, rejectionReason } = req.body;
  const updates = { status };
  if (status === PROPOSAL_STATUS.PRESENTED) updates.presentedAt = new Date();
  if (status === PROPOSAL_STATUS.APPROVED) updates.clientApprovedAt = new Date();
  if (status === PROPOSAL_STATUS.REJECTED) { updates.clientRejectedAt = new Date(); updates.rejectionReason = rejectionReason; }
  if (status === PROPOSAL_STATUS.IMPLEMENTED) updates.implementedAt = new Date();
  const proposal = await Proposal.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    updates,
    { new: true }
  );
  if (!proposal) return res.status(404).json(errorResponse('Proposal not found'));
  res.json(apiResponse(true, `Proposal ${status}`, proposal));
};
