// controllers/report.controller.js
const Report = require('../models/Report');
const { generatePortfolioReport } = require('../services/report.service');
const { apiResponse, paginatedResponse, errorResponse } = require('../utils/apiResponse');
const { paginate } = require('../utils/pagination');
const path = require('path');
const fs = require('fs');

exports.generateReport = async (req, res) => {
  const { type, portfolioId, clientId, parameters } = req.body;
  const report = await Report.create({
    organizationId: req.organizationId,
    requestedBy: req.user._id,
    clientId,
    portfolioId,
    type,
    title: `${type.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())} - ${new Date().toLocaleDateString('en-IN')}`,
    parameters: parameters || {},
    status: 'queued',
  });

  // Generate asynchronously
  setImmediate(async () => {
    try {
      if (type === 'portfolio_report' && portfolioId) {
        await generatePortfolioReport(report._id, portfolioId, req.organizationId);
      } else {
        // For other report types, mark as completed with placeholder
        await Report.findByIdAndUpdate(report._id, {
          status: 'completed',
          generatedAt: new Date(),
          fileUrl: null,
        });
      }
    } catch (err) {
      await Report.findByIdAndUpdate(report._id, { status: 'failed', errorMessage: err.message });
    }
  });

  res.status(202).json(apiResponse(true, 'Report generation queued', report));
};

exports.getReports = async (req, res) => {
  const { page, limit, skip } = paginate(req.query);
  const filter = { organizationId: req.organizationId };
  if (req.query.type) filter.type = req.query.type;
  if (req.query.status) filter.status = req.query.status;
  const [reports, total] = await Promise.all([
    Report.find(filter).populate('requestedBy', 'firstName lastName').sort({ createdAt: -1 }).skip(skip).limit(limit),
    Report.countDocuments(filter),
  ]);
  res.json(paginatedResponse(reports, total, page, limit));
};

exports.downloadReport = async (req, res) => {
  const report = await Report.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!report) return res.status(404).json(errorResponse('Report not found'));
  if (report.status !== 'completed' || !report.fileUrl) {
    return res.status(400).json(errorResponse('Report not ready yet'));
  }
  const filePath = path.join(__dirname, '../../', report.fileUrl);
  if (!fs.existsSync(filePath)) return res.status(404).json(errorResponse('Report file not found'));
  await Report.findByIdAndUpdate(report._id, { $inc: { downloadCount: 1 } });
  res.download(filePath, report.filename);
};
