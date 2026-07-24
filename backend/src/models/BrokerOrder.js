const mongoose = require('mongoose');
const brokerOrderSchema = new mongoose.Schema({
  organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
  tradeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trade', required: true, unique: true },
  connectionId: { type: mongoose.Schema.Types.ObjectId, ref: 'BrokerConnection', required: true },
  broker: { type: String, default: 'upstox' },
  mode: { type: String, enum: ['paper', 'upstox_live'], required: true },
  brokerOrderId: { type: String, required: true, unique: true },
  status: { type: String, enum: ['sent', 'filled', 'rejected', 'cancelled'], default: 'sent' },
  request: mongoose.Schema.Types.Mixed,
  rawUpdate: mongoose.Schema.Types.Mixed,
  filledPrice: Number,
  filledQuantity: Number,
  receivedAt: Date,
}, { timestamps: true });
module.exports = mongoose.model('BrokerOrder', brokerOrderSchema);
