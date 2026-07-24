// controllers/watchlist.controller.js
const Watchlist = require('../models/Watchlist');
const { getAllPrices } = require('../services/market.service');
const { apiResponse, errorResponse } = require('../utils/apiResponse');

exports.createWatchlist = async (req, res) => {
  const watchlist = await Watchlist.create({ ...req.body, organizationId: req.organizationId, userId: req.user._id });
  res.status(201).json(apiResponse(true, 'Watchlist created', watchlist));
};

exports.getWatchlists = async (req, res) => {
  const watchlists = await Watchlist.find({
    organizationId: req.organizationId,
    $or: [{ userId: req.user._id }, { isShared: true }],
  });
  res.json(apiResponse(true, 'Watchlists', watchlists));
};

exports.getWatchlist = async (req, res) => {
  const watchlist = await Watchlist.findOne({ _id: req.params.id, organizationId: req.organizationId });
  if (!watchlist) return res.status(404).json(errorResponse('Watchlist not found'));
  // Enrich with live prices
  const symbols = watchlist.items.map(i => i.symbol);
  const prices = await getAllPrices();
  const enriched = watchlist.toObject();
  enriched.items = enriched.items.map(item => ({
    ...item,
    currentPrice: prices[item.symbol] || null,
    isAlert: item.alertPrice && item.alertCondition
      ? (item.alertCondition === 'above' ? prices[item.symbol] >= item.alertPrice : prices[item.symbol] <= item.alertPrice)
      : false,
  }));
  res.json(apiResponse(true, 'Watchlist with prices', enriched));
};

exports.addSymbol = async (req, res) => {
  const watchlist = await Watchlist.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { $push: { items: req.body } },
    { new: true }
  );
  if (!watchlist) return res.status(404).json(errorResponse('Watchlist not found'));
  res.json(apiResponse(true, 'Symbol added to watchlist', watchlist));
};

exports.removeSymbol = async (req, res) => {
  const watchlist = await Watchlist.findOneAndUpdate(
    { _id: req.params.id, organizationId: req.organizationId },
    { $pull: { items: { _id: req.params.symbolId } } },
    { new: true }
  );
  if (!watchlist) return res.status(404).json(errorResponse('Watchlist not found'));
  res.json(apiResponse(true, 'Symbol removed', watchlist));
};

exports.deleteWatchlist = async (req, res) => {
  await Watchlist.findOneAndDelete({ _id: req.params.id, organizationId: req.organizationId, userId: req.user._id });
  res.json(apiResponse(true, 'Watchlist deleted'));
};
