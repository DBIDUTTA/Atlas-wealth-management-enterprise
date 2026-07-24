// server.js — Entry Point
require('dotenv').config();
require('express-async-errors');
const http = require('http');
const app = require('./src/app');
const { connectDB } = require('./src/config/db');
const { connectRedis } = require('./src/config/redis');
const { initSocket } = require('./src/config/socket');
const logger = require('./src/utils/logger');
const { startAllJobs } = require('./src/jobs/marketDataJob');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect databases
    await connectDB();
    await connectRedis();

    // Create HTTP server
    const server = http.createServer(app);

    // Initialize WebSocket
    initSocket(server);

    // Start background cron jobs
    startAllJobs();

    server.listen(PORT, () => {
      logger.info(`🚀 Atlas Wealth Backend running on port ${PORT} [${process.env.NODE_ENV}]`);
    });

    // Graceful shutdown
    const shutdown = (signal) => {
      logger.info(`${signal} received. Shutting down gracefully...`);
      server.close(() => {
        logger.info('HTTP server closed.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    process.on('unhandledRejection', (err) => {
      logger.error('Unhandled Rejection:', err.message);
      server.close(() => process.exit(1));
    });

    process.on('uncaughtException', (err) => {
      logger.error('Uncaught Exception:', err.message);
      process.exit(1);
    });
  } catch (err) {
    logger.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
