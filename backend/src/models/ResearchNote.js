// models/ResearchNote.js — Research Workspace
const mongoose = require('mongoose');

const researchNoteSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  symbol: { type: String, uppercase: true, trim: true },
  company: String,
  assetClass: String,
  sector: String,
  // Analyst data
  analystRating: { type: String, enum: ['strong_buy', 'buy', 'hold', 'sell', 'strong_sell'] },
  targetPrice: Number,
  currentPrice: Number,
  upside: Number,
  // Content
  investmentThesis: { type: String, required: true },
  catalysts: [String],
  risks: [String],
  valuation: String,
  summary: String,
  // Attachments
  attachments: [{
    filename: String,
    originalName: String,
    mimeType: String,
    size: Number,
    url: String,
    uploadedAt: { type: Date, default: Date.now },
  }],
  // Status
  status: { type: String, enum: ['draft', 'published', 'archived'], default: 'draft' },
  isPublic: { type: Boolean, default: false }, // Visible to all advisors in org
  publishedAt: Date,
  // Linked portfolios
  linkedPortfolios: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' }],
  // Tags
  tags: [String],
  views: { type: Number, default: 0 },
  likes: { type: Number, default: 0 },
}, { timestamps: true });

researchNoteSchema.index({ organizationId: 1, status: 1 });
researchNoteSchema.index({ symbol: 1 });
researchNoteSchema.index({ authorId: 1 });

module.exports = mongoose.model('ResearchNote', researchNoteSchema);
