// models/Document.js — Document Management
const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  // Linked to
  clientId: { type: mongoose.Schema.Types.ObjectId, ref: 'Client' },
  portfolioId: { type: mongoose.Schema.Types.ObjectId, ref: 'Portfolio' },
  tradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trade' },
  researchNoteId: { type: mongoose.Schema.Types.ObjectId, ref: 'ResearchNote' },
  // File info
  filename: { type: String, required: true },
  originalName: { type: String, required: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  url: { type: String, required: true },
  // Categorization
  category: {
    type: String,
    enum: ['kyc', 'contract', 'statement', 'research', 'trade_confirmation', 'compliance', 'report', 'other'],
    default: 'other',
  },
  description: String,
  tags: [String],
  isConfidential: { type: Boolean, default: false },
  expiresAt: Date,
}, { timestamps: true });

documentSchema.index({ organizationId: 1, clientId: 1 });
documentSchema.index({ organizationId: 1, category: 1 });

module.exports = mongoose.model('Document', documentSchema);
