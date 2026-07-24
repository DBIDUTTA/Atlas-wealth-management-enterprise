// config/socket.js — Socket.io Real-Time Setup
const { Server } = require('socket.io');
const logger = require('../utils/logger');
const { verifyToken } = require('../services/auth.service');

let io = null;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      credentials: true,
    },
    pingInterval: 10000,
    pingTimeout: 5000,
  });

  // Auth middleware for socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) return next(new Error('Authentication required'));
      const decoded = verifyToken(token);
      socket.userId = decoded.id;
      socket.orgId = decoded.organizationId;
      socket.role = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id} | User: ${socket.userId}`);

    // Join organization room (tenant isolation)
    socket.join(`org:${socket.orgId}`);
    // Join personal room
    socket.join(`user:${socket.userId}`);

    // Subscribe to portfolio updates
    socket.on('subscribe:portfolio', (portfolioId) => {
      socket.join(`portfolio:${portfolioId}`);
      logger.info(`Socket ${socket.id} subscribed to portfolio:${portfolioId}`);
    });

    // Subscribe to market data
    socket.on('subscribe:market', (symbols) => {
      if (Array.isArray(symbols)) {
        symbols.forEach(s => socket.join(`market:${s}`));
      }
    });

    // Subscribe to trade updates
    socket.on('subscribe:trade', (tradeId) => {
      socket.join(`trade:${tradeId}`);
    });

    socket.on('disconnect', (reason) => {
      logger.info(`Socket disconnected: ${socket.id} | Reason: ${reason}`);
    });
  });

  logger.info('Socket.io initialized');
  return io;
};

const getIO = () => {
  if (!io) throw new Error('Socket.io not initialized');
  return io;
};

// Emit helpers
const emitToOrg = (orgId, event, data) => {
  if (io) io.to(`org:${orgId}`).emit(event, data);
};

const emitToUser = (userId, event, data) => {
  if (io) io.to(`user:${userId}`).emit(event, data);
};

const emitToPortfolio = (portfolioId, event, data) => {
  if (io) io.to(`portfolio:${portfolioId}`).emit(event, data);
};

const emitMarketUpdate = (symbol, data) => {
  if (io) io.to(`market:${symbol}`).emit('market:price', { symbol, ...data });
};

const emitTradeUpdate = (tradeId, data) => {
  if (io) io.to(`trade:${tradeId}`).emit('trade:update', data);
};

module.exports = { initSocket, getIO, emitToOrg, emitToUser, emitToPortfolio, emitMarketUpdate, emitTradeUpdate };
