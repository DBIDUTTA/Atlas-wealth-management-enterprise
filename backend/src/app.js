// src/app.js — Express Application Setup
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const compression = require('compression');
const path = require('path');

const { errorHandler, notFound } = require('./middleware/errorHandler');
const { apiLimiter } = require('./middleware/rateLimit');
const logger = require('./utils/logger');
const { apiResponse } = require('./utils/apiResponse');

// Route imports
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const organizationRoutes = require('./routes/organization.routes');
const userRoutes = require('./routes/user.routes');
const clientRoutes = require('./routes/client.routes');
const portfolioRoutes = require('./routes/portfolio.routes');
const holdingRoutes = require('./routes/holding.routes');
const tradeRoutes = require('./routes/trade.routes');
const orderRoutes = require('./routes/order.routes');
const marketRoutes = require('./routes/market.routes');
const riskRoutes = require('./routes/risk.routes');
const complianceRoutes = require('./routes/compliance.routes');
const researchRoutes = require('./routes/research.routes');
const watchlistRoutes = require('./routes/watchlist.routes');
const notificationRoutes = require('./routes/notification.routes');
const auditRoutes = require('./routes/audit.routes');
const documentRoutes = require('./routes/document.routes');
const proposalRoutes = require('./routes/proposal.routes');
const workflowRoutes = require('./routes/workflow.routes');
const reportRoutes = require('./routes/report.routes');
const simulationRoutes = require('./routes/simulation.routes');
const aiRoutes = require('./routes/ai.routes');
const paymentRoutes = require('./routes/payment.routes');
const brokerRoutes = require('./routes/broker.routes');

const app = express();

// ─── Security Middleware ───────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-ID'],
}));

app.use(mongoSanitize()); // Prevent NoSQL injection
app.use(compression());    // Gzip compression

// ─── Request Parsing ──────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Logging ──────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined', {
    stream: { write: (msg) => logger.info(msg.trim()) },
  }));
}

// ─── Static Files ─────────────────────────────────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// ─── Rate Limiting ────────────────────────────────────────────────────────────
app.use('/api', apiLimiter);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json(apiResponse(true, 'Atlas Wealth API is operational', {
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
    uptime: process.uptime(),
  }));
});

// ─── API Routes ───────────────────────────────────────────────────────────────
const API = '/api/v1';

app.use(`${API}/auth`, authRoutes);
app.use(`${API}/admin`, adminRoutes);
app.use(`${API}/organizations`, organizationRoutes);
app.use(`${API}/users`, userRoutes);
app.use(`${API}/clients`, clientRoutes);
app.use(`${API}/portfolios`, portfolioRoutes);
app.use(`${API}/holdings`, holdingRoutes);
app.use(`${API}/trades`, tradeRoutes);
app.use(`${API}/orders`, orderRoutes);
app.use(`${API}/market`, marketRoutes);
app.use(`${API}/risk`, riskRoutes);
app.use(`${API}/compliance`, complianceRoutes);
app.use(`${API}/research`, researchRoutes);
app.use(`${API}/watchlists`, watchlistRoutes);
app.use(`${API}/notifications`, notificationRoutes);
app.use(`${API}/audit`, auditRoutes);
app.use(`${API}/documents`, documentRoutes);
app.use(`${API}/proposals`, proposalRoutes);
app.use(`${API}/workflows`, workflowRoutes);
app.use(`${API}/reports`, reportRoutes);
app.use(`${API}/simulate`, simulationRoutes);
app.use(`${API}/ai`, aiRoutes);
app.use(`${API}/payments`, paymentRoutes);
app.use(`${API}/brokers`, brokerRoutes);

// ─── 404 & Error Handlers ─────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
