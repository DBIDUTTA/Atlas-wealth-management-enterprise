// controllers/workflow.controller.js
const WorkflowStep = require('../models/WorkflowStep');
const Trade = require('../models/Trade');
const { apiResponse, errorResponse } = require('../utils/apiResponse');

exports.getWorkflow = async (req, res) => {
  const trade = await Trade.findOne({ _id: req.params.tradeId, organizationId: req.organizationId });
  if (!trade) return res.status(404).json(errorResponse('Trade not found'));
  const steps = await WorkflowStep.find({ tradeId: trade._id }).sort({ order: 1 });
  res.json(apiResponse(true, 'Trade workflow', { trade, steps }));
};

exports.getWorkflows = async (req, res) => {
  const filter = { organizationId: req.organizationId };
  if (req.query.status) filter.status = req.query.status;
  const steps = await WorkflowStep.find(filter)
    .populate('tradeId', 'tradeId symbol side quantity status')
    .sort({ createdAt: -1 }).limit(100);
  res.json(apiResponse(true, 'Workflow steps', steps));
};
