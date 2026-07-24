// controllers/document.controller.js
const Document = require('../models/Document');
const path = require('path');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const { createAuditLog } = require('../services/audit.service');
const { AUDIT_ACTION } = require('../utils/constants');

exports.uploadDocument = async (req, res) => {
  if (!req.file) return res.status(400).json(errorResponse('No file uploaded'));
  const doc = await Document.create({
    organizationId: req.organizationId,
    uploadedBy: req.user._id,
    clientId: req.body.clientId,
    portfolioId: req.body.portfolioId,
    tradeId: req.body.tradeId,
    researchNoteId: req.body.researchNoteId,
    filename: req.file.filename,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    url: `/uploads/documents/${req.file.filename}`,
    category: req.body.category || 'other',
    description: req.body.description,
    tags: req.body.tags ? req.body.tags.split(',') : [],
    isConfidential: req.body.isConfidential === 'true',
  });
  await createAuditLog({
    organizationId: req.organizationId,
    userId: req.user._id,
    userEmail: req.user.email,
    userRole: req.user.role,
    action: AUDIT_ACTION.CREATE,
    resourceType: 'document',
    resourceId: doc._id,
    resourceName: doc.originalName,
    description: `Document uploaded: ${doc.originalName} (${doc.category})`,
    success: true,
  });
  res.status(201).json(apiResponse(true, 'Document uploaded', doc));
};

exports.getDocuments = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.clientId) filter.clientId = req.query.clientId;
  if (req.query.portfolioId) filter.portfolioId = req.query.portfolioId;
  if (req.query.category) filter.category = req.query.category;
  const [docs, total] = await Promise.all([
    Document.find(filter).populate('uploadedBy', 'firstName lastName').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Document.countDocuments(filter),
  ]);
  res.json(paginatedResponse(docs, total, page, limit));
};

exports.deleteDocument = async (req, res) => {
  const doc = await Document.findOneAndDelete({ _id: req.params.id, organizationId: req.organizationId });
  if (!doc) return res.status(404).json(errorResponse('Document not found'));
  res.json(apiResponse(true, 'Document deleted'));
};
