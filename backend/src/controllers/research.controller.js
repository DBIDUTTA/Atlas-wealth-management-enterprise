// controllers/research.controller.js
const ResearchNote = require('../models/ResearchNote');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate, buildSortOptions } = require('../utils/pagination');
const { createNotification } = require('../services/notification.service');
const { NOTIFICATION_TYPE } = require('../utils/constants');
const User = require('../models/User');

exports.createNote = async (req, res) => {
  const note = await ResearchNote.create({ ...req.body, organizationId: req.organizationId, authorId: req.user._id });
  res.status(201).json(apiResponse(true, 'Research note created', note));
};

exports.getNotes = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = {
    organizationId: req.organizationId,
    $or: [{ authorId: req.user._id }, { isPublic: true }],
  };
  if (req.query.status) filter.status = req.query.status;
  if (req.query.symbol) filter.symbol = req.query.symbol.toUpperCase();
  if (req.query.analystRating) filter.analystRating = req.query.analystRating;
  if (req.query.search) filter.$text = { $search: req.query.search };
  const [notes, total] = await Promise.all([
    ResearchNote.find(filter)
      .populate('authorId', 'firstName lastName')
      .sort(buildSortOptions(req.query) || { createdAt: -1 })
      .skip(skip).limit(limit),
    ResearchNote.countDocuments(filter),
  ]);
  res.json(paginatedResponse(notes, total, page, limit));
};

exports.getNote = async (req, res) => {
  const note = await ResearchNote.findOne({
    _id: req.params.id,
    organizationId: req.organizationId,
    $or: [{ authorId: req.user._id }, { isPublic: true }],
  }).populate('authorId', 'firstName lastName email');
  if (!note) return res.status(404).json(errorResponse('Research note not found'));
  note.views += 1;
  await note.save();
  res.json(apiResponse(true, 'Research note', note));
};

exports.updateNote = async (req, res) => {
  const note = await ResearchNote.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId, authorId: req.user._id },
    req.body,
    { new: true, runValidators: true }
  );
  if (!note) return res.status(404).json(errorResponse('Note not found or permission denied'));
  res.json(apiResponse(true, 'Note updated', note));
};

exports.publishNote = async (req, res) => {
  const note = await ResearchNote.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId, authorId: req.user._id },
    { status: 'published', publishedAt: new Date(), isPublic: true },
    { new: true }
  );
  if (!note) return res.status(404).json(errorResponse('Note not found'));
  // Notify all advisors in org
  const advisors = await User.find({ organizationId: req.organizationId, isActive: true, _id: { $ne: req.user._id } });
  for (const advisor of advisors) {
    await createNotification({
      userId: advisor._id,
      organizationId: req.organizationId,
      type: NOTIFICATION_TYPE.RESEARCH_PUBLISHED,
      title: `New Research: ${note.symbol || note.title}`,
      message: `${req.user.firstName} published research on ${note.symbol || note.title}`,
      priority: 'low',
      actionUrl: `/research/${note._id}`,
    });
  }
  res.json(apiResponse(true, 'Research note published', note));
};

exports.deleteNote = async (req, res) => {
  const note = await ResearchNote.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId, authorId: req.user._id },
    { status: 'archived' },
    { new: true }
  );
  if (!note) return res.status(404).json(errorResponse('Note not found'));
  res.json(apiResponse(true, 'Note archived'));
};
