// jobs/marketDataJob.js — Background Cron Jobs
const cron = require('node-cron');
const { updateMarketPrices, seedMarketData } = require('../services/market.service');
const { updateAllPortfolios } = require('../services/portfolio.service');
const { runComplianceScan } = require('../services/compliance.service');
const Organization = require('../models/Organization');
const logger = require('../utils/logger');

let marketJob = null;
let portfolioJob = null;
let complianceJob = null;

/**
 * Start all background jobs
 */
const startAllJobs = async () => {
  // Seed market data on startup
  try {
    await seedMarketData();
  } catch (err) {
    logger.warn('Market data seed failed:', err.message);
  }

  // ── Job 1: Market Price Updates every 5 seconds ────────────────────────────
  // Uses setInterval instead of cron for sub-minute frequency
  const MARKET_INTERVAL = parseInt(process.env.MARKET_UPDATE_INTERVAL) || 5000;
  marketJob = setInterval(async () => {
    try {
      await updateMarketPrices();
    } catch (err) {
      logger.error('Market data job error:', err.message);
    }
  }, MARKET_INTERVAL);
  logger.info(`Market data job started: updates every ${MARKET_INTERVAL}ms`);

  // ── Job 2: Portfolio P&L Update every 30 seconds ───────────────────────────
  portfolioJob = cron.schedule('*/30 * * * * *', async () => {
    try {
      const orgs = await Organization.find({ status: 'active' }).select('_id').lean();
      for (const org of orgs) {
        await updateAllPortfolios(org._id).catch(err => {
          logger.error(`Portfolio update error for org ${org._id}:`, err.message);
        });
      }
    } catch (err) {
      logger.error('Portfolio update job error:', err.message);
    }
  }, { scheduled: true });
  logger.info('Portfolio P&L job started: runs every 30 seconds');

  // ── Job 3: Compliance Scan every 1 hour ────────────────────────────────────
  complianceJob = cron.schedule('0 * * * *', async () => {
    try {
      logger.info('Running scheduled compliance scan...');
      const orgs = await Organization.find({ status: 'active' }).select('_id').lean();
      for (const org of orgs) {
        await runComplianceScan(org._id).catch(err => {
          logger.error(`Compliance scan error for org ${org._id}:`, err.message);
        });
      }
    } catch (err) {
      logger.error('Compliance scan job error:', err.message);
    }
  }, { scheduled: true });
  logger.info('Compliance scan job started: runs every hour');
};

/**
 * Stop all jobs (for graceful shutdown)
 */
const stopAllJobs = () => {
  if (marketJob) clearInterval(marketJob);
  if (portfolioJob) portfolioJob.stop();
  if (complianceJob) complianceJob.stop();
  logger.info('All background jobs stopped');
};

module.exports = { startAllJobs, stopAllJobs };
