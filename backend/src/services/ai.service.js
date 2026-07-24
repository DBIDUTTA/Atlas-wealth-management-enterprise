// services/ai.service.js — AI Portfolio Advisor (Copilot)
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const Trade = require('../models/Trade');
const RiskAlert = require('../models/RiskAlert');
const ComplianceAlert = require('../models/ComplianceAlert');
const Client = require('../models/Client');
const logger = require('../utils/logger');
const axios = require('axios');

// Grok exposes an OpenAI-compatible API. Keep the rule-based engine as the
// zero-cost, no-key default so a local demo is fully usable without a vendor.
let grok = null;
try {
  if (process.env.GROK_API_KEY && process.env.GROK_API_KEY !== 'your_grok_api_key') {
    grok = { apiKey: process.env.GROK_API_KEY };
  }
} catch (err) {
  logger.warn('Grok not available. Using rule-based AI fallback.');
}

/**
 * Build portfolio context for the AI
 */
const buildPortfolioContext = async (portfolioId, organizationId) => {
  const [portfolio, holdings, recentTrades, riskAlerts, complianceAlerts] = await Promise.all([
    Portfolio.findById(portfolioId).populate('clientId', 'firstName lastName riskAppetite'),
    Holding.find({ portfolioId, isActive: true }).sort({ currentValue: -1 }).limit(10),
    Trade.find({ portfolioId }).sort({ createdAt: -1 }).limit(5),
    RiskAlert.find({ portfolioId, isResolved: false }).limit(5),
    ComplianceAlert.find({ portfolioId, status: 'open' }).limit(5),
  ]);

  const topHoldings = holdings.map(h => `${h.symbol} (${h.weight?.toFixed(1)}%, P&L: ${h.unrealizedGainPct?.toFixed(1)}%)`);
  const sectorExp = portfolio.sectorExposure ? Object.entries(portfolio.sectorExposure).map(([s, v]) => `${s}: ${v}%`).join(', ') : 'N/A';

  return `
Portfolio: ${portfolio.name} | Client: ${portfolio.clientId?.firstName} ${portfolio.clientId?.lastName}
Current Value: ₹${portfolio.currentValue?.toLocaleString()} | Invested: ₹${portfolio.investedValue?.toLocaleString()}
Absolute Gain: ₹${portfolio.absoluteGain?.toLocaleString()} (${portfolio.absoluteGainPct?.toFixed(2)}%)
Day Gain: ₹${portfolio.dayGain?.toLocaleString()} (${portfolio.dayGainPct?.toFixed(2)}%)
Sharpe Ratio: ${portfolio.riskMetrics?.sharpeRatio} | Beta: ${portfolio.riskMetrics?.beta} | Volatility: ${portfolio.riskMetrics?.volatility}%
VaR (95%): ₹${portfolio.riskMetrics?.var95?.toLocaleString()}
Top Holdings: ${topHoldings.join(', ')}
Sector Exposure: ${sectorExp}
Open Risk Alerts: ${riskAlerts.length} | Compliance Alerts: ${complianceAlerts.length}
Recent Trades: ${recentTrades.map(t => `${t.symbol} ${t.side} ${t.quantity} @ ₹${t.executedPrice || t.estimatedPrice} [${t.status}]`).join(', ')}
Client Risk Appetite: ${portfolio.clientId?.riskAppetite || 'moderate'}
  `.trim();
};

/**
 * Deterministic rule-based AI fallback responses
 */
const ruleBasedResponse = async (question, context) => {
  const q = question.toLowerCase();

  if (q.includes('risk') && q.includes('increas')) {
    return `Based on the portfolio data:\n• ${context.includes('Volatility') ? 'Volatility has increased in recent market sessions' : 'Risk metrics have shifted'}\n• Review top concentration positions which may be driving beta higher\n• Consider rebalancing if any sector exceeds 35% exposure\n• Check open risk alerts for specific triggers`;
  }
  if (q.includes('sell') || q.includes('what if')) {
    return `Use the What-If Simulation engine to model this scenario exactly — it will compute expected return, risk metrics, sector allocation, cash balance, portfolio beta, VaR, and Sharpe Ratio without executing the trade. Navigate to Portfolio → Simulate Trade.`;
  }
  if (q.includes('performance') || q.includes('return')) {
    return `Portfolio performance is driven by allocation mix and market conditions. Based on current metrics, review:\n• Holdings with negative unrealized P&L\n• Sector concentration vs benchmark\n• Compare Sharpe ratio against risk-free rate (6.5%)\n• Annual return vs benchmark NIFTY50`;
  }
  if (q.includes('compliance') || q.includes('alert')) {
    return `Review the Compliance Center for open violations. Common issues include: concentration limits (>25% single stock), KYC expiry, restricted securities trading, and sector exposure breaches. Each alert shows the specific rule violated and recommended action.`;
  }
  if (q.includes('rebalanc')) {
    return `Rebalancing recommendation: Compare current allocation vs target. Trim positions exceeding target by >5%. Consider tax implications before selling. Use the Proposal Builder to design the rebalanced portfolio and run simulation before executing trades.`;
  }
  return `I'm your Atlas AI Copilot. I can analyze this portfolio's risk drivers, explain performance attribution, suggest rebalancing opportunities, flag compliance concerns, and help you run what-if simulations. What specific aspect would you like to explore?`;
};

/**
 * Answer advisor question about a portfolio
 */
const askPortfolioQuestion = async (portfolioId, question, organizationId) => {
  const context = await buildPortfolioContext(portfolioId, organizationId);

  if (grok) {
    try {
      const completion = await axios.post('https://api.x.ai/v1/chat/completions', {
        model: process.env.GROK_MODEL || 'grok-3-mini', messages: [
          {
            role: 'system',
            content: `You are Atlas AI Copilot, an expert wealth management AI assistant for institutional advisors at a financial firm. You have deep knowledge of portfolio management, risk analysis, compliance, and Indian financial markets. Answer concisely and professionally. Always refer to specific portfolio data when available. Portfolio Context:\n${context}`,
          },
          { role: 'user', content: question },
        ],
        max_tokens: 500,
        temperature: 0.3,
      }, { headers: { Authorization: `Bearer ${grok.apiKey}`, 'Content-Type': 'application/json' }, timeout: 20000 });
      return {
        answer: completion.data.choices[0].message.content,
        source: 'grok',
        context: { portfolioSummary: context.split('\n').slice(0, 4).join('\n') },
      };
    } catch (err) {
      logger.warn('Grok request failed, falling back to rule-based:', err.message);
    }
  }

  const answer = await ruleBasedResponse(question, context);
  return {
    answer,
    source: 'rule_based',
    context: { portfolioSummary: context.split('\n').slice(0, 4).join('\n') },
  };
};

module.exports = { askPortfolioQuestion, buildPortfolioContext };
