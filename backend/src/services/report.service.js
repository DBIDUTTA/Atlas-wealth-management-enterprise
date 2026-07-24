// services/report.service.js — PDF Report Generation
const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Trade = require('../models/Trade');
const Report = require('../models/Report');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

const UPLOAD_DIR = path.join(__dirname, '../../uploads/reports');

// Ensure dir exists
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

/**
 * Generate Portfolio Report PDF
 */
const generatePortfolioReport = async (reportId, portfolioId, organizationId) => {
  try {
    await Report.findByIdAndUpdate(reportId, { status: 'generating' });

    const portfolio = await Portfolio.findById(portfolioId)
      .populate('clientId', 'firstName lastName email phone')
      .populate('advisorId', 'firstName lastName email');

    const holdings = await Holding.find({ portfolioId, isActive: true }).sort({ currentValue: -1 });
    const recentTrades = await Trade.find({ portfolioId }).sort({ createdAt: -1 }).limit(10);

    const filename = `portfolio_report_${uuidv4()}.pdf`;
    const filepath = path.join(UPLOAD_DIR, filename);
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const stream = fs.createWriteStream(filepath);
    doc.pipe(stream);

    // ── Header ────────────────────────────────────────────────────────────────
    doc.fontSize(24).font('Helvetica-Bold').text('ATLAS WEALTH PLATFORM', 50, 50);
    doc.fontSize(16).font('Helvetica').text('Portfolio Report', 50, 80);
    doc.fontSize(10).text(`Generated: ${new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`, 50, 100);
    doc.moveTo(50, 120).lineTo(545, 120).stroke();

    // ── Client Info ───────────────────────────────────────────────────────────
    doc.fontSize(14).font('Helvetica-Bold').text('Client Information', 50, 135);
    doc.fontSize(10).font('Helvetica');
    doc.text(`Name: ${portfolio.clientId?.firstName} ${portfolio.clientId?.lastName}`, 50, 155);
    doc.text(`Email: ${portfolio.clientId?.email}`, 50, 170);
    doc.text(`Advisor: ${portfolio.advisorId?.firstName} ${portfolio.advisorId?.lastName}`, 50, 185);
    doc.text(`Portfolio: ${portfolio.name} (${portfolio.portfolioId})`, 50, 200);

    // ── Portfolio Summary ─────────────────────────────────────────────────────
    doc.fontSize(14).font('Helvetica-Bold').text('Portfolio Summary', 50, 230);
    const summaryY = 250;
    const col1 = 50, col2 = 200, col3 = 350;
    doc.fontSize(10).font('Helvetica');
    doc.text('Current Value:', col1, summaryY); doc.text(`₹${(portfolio.currentValue || 0).toLocaleString('en-IN')}`, col2, summaryY);
    doc.text('Invested Value:', col1, summaryY + 15); doc.text(`₹${(portfolio.investedValue || 0).toLocaleString('en-IN')}`, col2, summaryY + 15);
    doc.text('Total Gain:', col1, summaryY + 30); doc.text(`₹${(portfolio.absoluteGain || 0).toLocaleString('en-IN')} (${(portfolio.absoluteGainPct || 0).toFixed(2)}%)`, col2, summaryY + 30);
    doc.text('Day Gain:', col1, summaryY + 45); doc.text(`₹${(portfolio.dayGain || 0).toLocaleString('en-IN')} (${(portfolio.dayGainPct || 0).toFixed(2)}%)`, col2, summaryY + 45);
    doc.text('Sharpe Ratio:', col3, summaryY); doc.text(`${(portfolio.riskMetrics?.sharpeRatio || 0).toFixed(2)}`, col3 + 100, summaryY);
    doc.text('Beta:', col3, summaryY + 15); doc.text(`${(portfolio.riskMetrics?.beta || 1).toFixed(2)}`, col3 + 100, summaryY + 15);
    doc.text('Volatility:', col3, summaryY + 30); doc.text(`${(portfolio.riskMetrics?.volatility || 0).toFixed(2)}%`, col3 + 100, summaryY + 30);
    doc.text('VaR (95%):', col3, summaryY + 45); doc.text(`₹${(portfolio.riskMetrics?.var95 || 0).toLocaleString('en-IN')}`, col3 + 100, summaryY + 45);

    // ── Holdings Table ────────────────────────────────────────────────────────
    doc.addPage();
    doc.fontSize(14).font('Helvetica-Bold').text('Holdings', 50, 50);
    let y = 75;
    // Table header
    doc.fontSize(9).font('Helvetica-Bold');
    doc.text('Symbol', 50, y); doc.text('Qty', 130, y); doc.text('Avg Cost', 175, y);
    doc.text('Curr Price', 235, y); doc.text('Value', 300, y); doc.text('Gain/Loss', 370, y); doc.text('G/L %', 450, y);
    doc.moveTo(50, y + 12).lineTo(545, y + 12).stroke();
    y += 20;
    doc.font('Helvetica').fontSize(9);
    for (const h of holdings) {
      if (y > 720) { doc.addPage(); y = 50; }
      doc.text(h.symbol, 50, y); doc.text(h.quantity.toString(), 130, y);
      doc.text(`₹${h.averageCost.toLocaleString('en-IN')}`, 175, y);
      doc.text(`₹${(h.currentPrice || 0).toLocaleString('en-IN')}`, 235, y);
      doc.text(`₹${(h.currentValue || 0).toLocaleString('en-IN')}`, 300, y);
      doc.text(`₹${(h.unrealizedGain || 0).toLocaleString('en-IN')}`, 370, y);
      doc.text(`${(h.unrealizedGainPct || 0).toFixed(2)}%`, 450, y);
      y += 15;
    }

    // ── Footer ────────────────────────────────────────────────────────────────
    doc.fontSize(8).font('Helvetica').text(
      'This report is confidential and intended solely for the named client. Atlas Wealth Platform.',
      50, 780, { align: 'center', width: 495 }
    );

    doc.end();

    await new Promise((resolve, reject) => {
      stream.on('finish', resolve);
      stream.on('error', reject);
    });

    const stat = fs.statSync(filepath);
    await Report.findByIdAndUpdate(reportId, {
      status: 'completed',
      fileUrl: `/uploads/reports/${filename}`,
      filename,
      fileSize: stat.size,
      generatedAt: new Date(),
    });

    logger.info(`Portfolio report generated: ${filename}`);
    return { filename, fileUrl: `/uploads/reports/${filename}` };
  } catch (err) {
    await Report.findByIdAndUpdate(reportId, { status: 'failed', errorMessage: err.message });
    logger.error('Report generation failed:', err.message);
    throw err;
  }
};

module.exports = { generatePortfolioReport };
