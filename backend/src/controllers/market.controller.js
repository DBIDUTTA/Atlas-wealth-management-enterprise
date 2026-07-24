// controllers/market.controller.js
const MarketData = require('../models/MarketData');
const Watchlist = require('../models/Watchlist');
const { getAllPrices, getMarketData } = require('../services/market.service');
const { apiResponse, errorResponse } = require('../utils/apiResponse');

exports.getMarketOverview = async (req, res) => {
  const indices = await MarketData.find({ assetClass: 'index' }).sort({ symbol: 1 });
  const topGainers = await MarketData.find({ assetClass: 'equity', changePct: { $gt: 0 } }).sort({ changePct: -1 }).limit(5);
  const topLosers = await MarketData.find({ assetClass: 'equity', changePct: { $lt: 0 } }).sort({ changePct: 1 }).limit(5);
  res.json(apiResponse(true, 'Market overview', { indices, topGainers, topLosers }));
};

exports.getPrice = async (req, res) => {
  const { symbol } = req.params;
  const data = await MarketData.findOne({ symbol: symbol.toUpperCase() });
  if (!data) return res.status(404).json(errorResponse(`No market data for symbol: ${symbol}`));
  res.json(apiResponse(true, 'Market price', data));
};

exports.getPrices = async (req, res) => {
  const symbols = req.query.symbols?.split(',').map(s => s.trim().toUpperCase()) || [];
  const data = await getMarketData(symbols);
  res.json(apiResponse(true, 'Market prices', data));
};

exports.getAllPrices = async (req, res) => {
  const prices = await getAllPrices();
  res.json(apiResponse(true, 'All market prices', prices));
};

exports.searchSymbols = async (req, res) => {
  const { q } = req.query;
  if (!q || q.length < 1) return res.status(400).json(errorResponse('Query parameter q is required'));
  const results = await MarketData.find({
    $or: [
      { symbol: { $regex: q, $options: 'i' } },
      { name: { $regex: q, $options: 'i' } },
    ],
    isActive: true,
  }).limit(20).select('symbol name exchange assetClass sector currentPrice changePct');
  res.json(apiResponse(true, 'Symbol search results', results));
};
