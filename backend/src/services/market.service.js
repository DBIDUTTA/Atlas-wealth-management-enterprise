// services/market.service.js — Market Data Service
const MarketData = require('../models/MarketData');
const { setCache, getCache } = require('./cache.service');
const { emitMarketUpdate } = require('../config/socket');
const logger = require('../utils/logger');

// ─── Simulated Market Data Seed ───────────────────────────────────────────────
// In production: replace with Alpha Vantage / Yahoo Finance / NSE API
const SEED_SYMBOLS = [
  { symbol: 'RELIANCE', name: 'Reliance Industries Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'Energy', country: 'India', basePrice: 2850, beta: 1.1 },
  { symbol: 'TCS', name: 'Tata Consultancy Services', exchange: 'NSE', assetClass: 'equity', sector: 'IT', country: 'India', basePrice: 3920, beta: 0.9 },
  { symbol: 'INFY', name: 'Infosys Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'IT', country: 'India', basePrice: 1720, beta: 0.85 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'Banking', country: 'India', basePrice: 1680, beta: 1.0 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'Banking', country: 'India', basePrice: 1180, beta: 1.1 },
  { symbol: 'WIPRO', name: 'Wipro Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'IT', country: 'India', basePrice: 520, beta: 0.8 },
  { symbol: 'SBIN', name: 'State Bank of India', exchange: 'NSE', assetClass: 'equity', sector: 'Banking', country: 'India', basePrice: 820, beta: 1.3 },
  { symbol: 'BAJFINANCE', name: 'Bajaj Finance Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'NBFC', country: 'India', basePrice: 7200, beta: 1.5 },
  { symbol: 'ASIANPAINT', name: 'Asian Paints Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'Consumer', country: 'India', basePrice: 2950, beta: 0.7 },
  { symbol: 'MARUTI', name: 'Maruti Suzuki India Ltd', exchange: 'NSE', assetClass: 'equity', sector: 'Auto', country: 'India', basePrice: 12500, beta: 1.0 },
  { symbol: 'NIFTY50', name: 'NIFTY 50 Index', exchange: 'NSE', assetClass: 'index', sector: 'Index', country: 'India', basePrice: 24500, beta: 1.0 },
  { symbol: 'SENSEX', name: 'BSE SENSEX', exchange: 'BSE', assetClass: 'index', sector: 'Index', country: 'India', basePrice: 80500, beta: 1.0 },
  { symbol: 'AAPL', name: 'Apple Inc.', exchange: 'NASDAQ', assetClass: 'equity', sector: 'Technology', country: 'USA', basePrice: 195, beta: 1.2 },
  { symbol: 'MSFT', name: 'Microsoft Corp.', exchange: 'NASDAQ', assetClass: 'equity', sector: 'Technology', country: 'USA', basePrice: 420, beta: 0.9 },
  { symbol: 'GOOGL', name: 'Alphabet Inc.', exchange: 'NASDAQ', assetClass: 'equity', sector: 'Technology', country: 'USA', basePrice: 178, beta: 1.1 },
  { symbol: 'GOLD', name: 'Gold (per 10g)', exchange: 'MCX', assetClass: 'commodity', sector: 'Commodity', country: 'Global', basePrice: 73000, beta: -0.1 },
  { symbol: 'CRUDEOIL', name: 'Crude Oil (per barrel)', exchange: 'MCX', assetClass: 'commodity', sector: 'Commodity', country: 'Global', basePrice: 6800, beta: 0.5 },
  { symbol: 'USDINR', name: 'USD/INR Exchange Rate', exchange: 'FOREX', assetClass: 'forex', sector: 'Forex', country: 'Global', basePrice: 83.5, beta: 0 },
  { symbol: 'BTC', name: 'Bitcoin', exchange: 'CRYPTO', assetClass: 'crypto', sector: 'Crypto', country: 'Global', basePrice: 68000, beta: 2.0 },
  { symbol: 'NIFTYBANK', name: 'Bank NIFTY Index', exchange: 'NSE', assetClass: 'index', sector: 'Banking', country: 'India', basePrice: 52000, beta: 1.2 },
];

let priceCache = {}; // In-memory price store for simulation

/**
 * Initialize market data in MongoDB
 */
const seedMarketData = async () => {
  for (const sym of SEED_SYMBOLS) {
    await MarketData.findOneAndUpdate(
      { symbol: sym.symbol },
      {
        $setOnInsert: {
          ...sym,
          currentPrice: sym.basePrice,
          previousClose: sym.basePrice * (1 - (Math.random() * 0.02 - 0.01)),
          change: 0,
          changePct: 0,
          currency: sym.country === 'USA' ? 'USD' : sym.assetClass === 'forex' ? 'INR' : 'INR',
          source: 'simulated',
        },
      },
      { upsert: true, new: true }
    );
    priceCache[sym.symbol] = sym.basePrice;
  }
  logger.info(`Market data seeded: ${SEED_SYMBOLS.length} symbols`);
};

/**
 * Simulate price tick — realistic random walk
 */
const simulatePriceTick = (symbol, currentPrice, beta = 1.0) => {
  const volatility = 0.0015 * beta; // ~0.15% per tick * beta
  const drift = (Math.random() - 0.5) * 2 * volatility;
  const newPrice = parseFloat((currentPrice * (1 + drift)).toFixed(2));
  return Math.max(newPrice, 1); // Floor at 1
};

/**
 * Update all market prices (called by cron job)
 */
const updateMarketPrices = async () => {
  try {
    const instruments = await MarketData.find({ isActive: true }).lean();
    const updates = [];
    const emits = [];

    for (const inst of instruments) {
      const newPrice = simulatePriceTick(inst.symbol, inst.currentPrice, inst.beta || 1.0);
      const change = parseFloat((newPrice - (inst.previousClose || inst.currentPrice)).toFixed(2));
      const changePct = parseFloat(((change / (inst.previousClose || inst.currentPrice)) * 100).toFixed(2));

      priceCache[inst.symbol] = newPrice;

      updates.push({
        updateOne: {
          filter: { symbol: inst.symbol },
          update: {
            $set: {
              currentPrice: newPrice,
              change,
              changePct,
              lastUpdated: new Date(),
            },
          },
        },
      });

      emits.push({ symbol: inst.symbol, currentPrice: newPrice, change, changePct, lastUpdated: new Date() });
    }

    if (updates.length > 0) await MarketData.bulkWrite(updates);

    // Cache all prices in Redis
    const { setCache } = require('./cache.service');
    await setCache('market:prices:all', priceCache, 30);

    // Emit via WebSocket
    for (const data of emits) {
      emitMarketUpdate(data.symbol, data);
    }
  } catch (err) {
    logger.error('Market price update failed:', err.message);
  }
};

/**
 * Get price for a single symbol
 */
const getPrice = async (symbol) => {
  if (priceCache[symbol]) return priceCache[symbol];
  const data = await MarketData.findOne({ symbol: symbol.toUpperCase() });
  if (data) {
    priceCache[symbol] = data.currentPrice;
    return data.currentPrice;
  }
  return null;
};

/**
 * Get all current prices (from cache or DB)
 */
const getAllPrices = async () => {
  const cached = await getCache('market:prices:all');
  if (cached) return cached;
  const data = await MarketData.find({ isActive: true }).lean();
  const prices = {};
  data.forEach(d => { prices[d.symbol] = d.currentPrice; });
  return prices;
};

/**
 * Get market data with details
 */
const getMarketData = async (symbols = []) => {
  const filter = { isActive: true };
  if (symbols.length > 0) filter.symbol = { $in: symbols.map(s => s.toUpperCase()) };
  return MarketData.find(filter).sort({ symbol: 1 });
};

module.exports = { seedMarketData, updateMarketPrices, getPrice, getAllPrices, getMarketData, SEED_SYMBOLS };
