// models/WorkflowStep.js — Trade Workflow Engine Steps
const mongoose = require('mongoose');
const { WORKFLOW_STEP } = require('../utils/constants');

const workflowStepSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  tradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trade', required: true, index: true },
  step: { type: String, enum: Object.values(WORKFLOW_STEP), required: true },
  status: { type: String, enum: ['pending', 'in_progress', 'completed', 'failed', 'skipped'], default: 'pending' },
  startedAt: Date,
  completedAt: Date,
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  performedByRole: String,
  notes: String,
  metadata: mongoose.Schema.Types.Mixed,
  order: { type: Number, required: true }, // Step order in workflow
}, { timestamps: true });

workflowStepSchema.index({ tradeId: 1, order: 1 });

module.exports = mongoose.model('WorkflowStep', workflowStepSchema);
