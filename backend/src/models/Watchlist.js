// models/Watchlist.js — Market Watchlists
const mongoose = require('mongoose');

const watchlistItemSchema = new mongoose.Schema({
  symbol: { type: String, required: true, uppercase: true },
  name: String,
  exchange: String,
  assetClass: String,
  alertPrice: Number,
  alertCondition: { type: String, enum: ['above', 'below'] },
  notes: String,
  addedAt: { type: Date, default: Date.now },
}, { _id: true });

const watchlistSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true, default: 'My Watchlist' },
  description: String,
  items: [watchlistItemSchema],
  isDefault: { type: Boolean, default: false },
  isShared: { type: Boolean, default: false }, // Visible to org
}, { timestamps: true });

watchlistSchema.index({ organizationId: 1, userId: 1 });

module.exports = mongoose.model('Watchlist', watchlistSchema);
