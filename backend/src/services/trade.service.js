// services/trade.service.js — Trade Lifecycle Service
const Trade = require('../models/Trade');
const Portfolio = require('../models/Portfolio');
const Holding = require('../models/Holding');
const WorkflowStep = require('../models/WorkflowStep');
const { runPreTradeChecks } = require('./risk.service');
const { createNotification } = require('./notification.service');
const { createAuditLog } = require('./audit.service');
const { emitTradeUpdate } = require('../config/socket');
const { getPrice } = require('./market.service');
const { TRADE_STATUS, WORKFLOW_STEP, NOTIFICATION_TYPE, AUDIT_ACTION, ORDER_SIDE } = require('../utils/constants');
const logger = require('../utils/logger');

/**
 * Submit a new trade — runs risk checks, creates workflow
 */
const submitTrade = async (tradeData, user, organization) => {
  const portfolio = await Portfolio.findById(tradeData.portfolioId);
  if (!portfolio) throw Object.assign(new Error('Portfolio not found'), { statusCode: 404 });
  if (portfolio.organizationId.toString() !== organization._id.toString()) {
    throw Object.assign(new Error('Portfolio does not belong to your organization'), { statusCode: 403 });
  }

  // Get current market price
  const currentPrice = await getPrice(tradeData.symbol) || tradeData.estimatedPrice;
  tradeData.estimatedPrice = currentPrice;
  tradeData.estimatedAmount = tradeData.quantity * currentPrice;

  // Create trade in DRAFT state
  const trade = await Trade.create({
    ...tradeData,
    organizationId: organization._id,
    advisorId: user._id,
    clientId: portfolio.clientId,
    status: TRADE_STATUS.DRAFT,
    submittedAt: new Date(),
  });

  // Create workflow steps
  const workflowSteps = [
    { step: WORKFLOW_STEP.DRAFT, order: 1, status: 'completed', completedAt: new Date() },
    { step: WORKFLOW_STEP.RISK_CHECK, order: 2, status: 'in_progress', startedAt: new Date() },
    { step: WORKFLOW_STEP.COMPLIANCE_CHECK, order: 3, status: 'pending' },
    { step: WORKFLOW_STEP.MANAGER_APPROVAL, order: 4, status: 'pending' },
    { step: WORKFLOW_STEP.EXECUTION, order: 5, status: 'pending' },
    { step: WORKFLOW_STEP.SETTLEMENT, order: 6, status: 'pending' },
  ];

  await WorkflowStep.insertMany(
    workflowSteps.map(ws => ({ ...ws, tradeId: trade._id, organizationId: organization._id }))
  );

  // Run pre-trade risk checks
  const riskResult = await runPreTradeChecks(trade, portfolio, organization);
  await Trade.findByIdAndUpdate(trade._id, {
    preTradeChecks: riskResult.checks,
    riskScore: riskResult.riskScore,
  });

  // Emit trade created event
  emitTradeUpdate(trade._id.toString(), { tradeId: trade.tradeId, status: TRADE_STATUS.DRAFT, riskResult });

  // Check if needs manager approval (large trade)
  const needsManagerApproval = tradeData.estimatedAmount >= (organization.settings?.tradeApprovalThreshold || 100000);

  if (riskResult.passed) {
    // Auto-advance to validated
    await advanceToValidated(trade._id, organization._id, riskResult);

    if (needsManagerApproval) {
      await advanceToPendingApproval(trade._id, organization._id);
    } else {
      // Auto-approve and queue for execution
      await advanceToApproved(trade._id, organization._id, user._id, 'Auto-approved (within limits)');
    }
  } else {
    // Risk check failed — block trade
    await Trade.findByIdAndUpdate(trade._id, {
      status: TRADE_STATUS.REJECTED,
      rejectedAt: new Date(),
      rejectionReason: `Pre-trade risk check failed: ${riskResult.blockingFailures.join('; ')}`,
    });
    await WorkflowStep.findOneAndUpdate(
      { tradeId: trade._id, step: WORKFLOW_STEP.RISK_CHECK },
      { status: 'failed', completedAt: new Date(), notes: riskResult.blockingFailures.join('; ') }
    );
  }

  // Notify advisor
  await createNotification({
    userId: user._id,
    organizationId: organization._id,
    type: NOTIFICATION_TYPE.SYSTEM,
    title: riskResult.passed ? 'Trade Submitted Successfully' : 'Trade Blocked by Risk Engine',
    message: riskResult.passed
      ? `Trade ${trade.tradeId} for ${trade.symbol} has been submitted`
      : `Trade ${trade.tradeId} blocked: ${riskResult.blockingFailures[0]}`,
    priority: riskResult.passed ? 'medium' : 'high',
    tradeId: trade._id,
    actionUrl: `/trades/${trade._id}`,
  });

  await createAuditLog({
    organizationId: organization._id,
    userId: user._id,
    userEmail: user.email,
    userRole: user.role,
    action: AUDIT_ACTION.CREATE,
    resourceType: 'trade',
    resourceId: trade._id,
    resourceName: trade.tradeId,
    description: `Trade ${trade.tradeId} submitted for ${trade.symbol} (${trade.side} ${trade.quantity} @ ₹${currentPrice})`,
    success: true,
  });

  return await Trade.findById(trade._id).populate('portfolioId', 'name portfolioId');
};

const advanceToValidated = async (tradeId, orgId, riskResult) => {
  await Trade.findByIdAndUpdate(tradeId, {
    status: TRADE_STATUS.VALIDATED,
    validatedAt: new Date(),
    'riskApproval.status': 'approved',
    'riskApproval.approvedAt': new Date(),
    'riskApproval.notes': 'Automated risk check passed',
  });
  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.RISK_CHECK },
    { status: 'completed', completedAt: new Date() }
  );
  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.COMPLIANCE_CHECK },
    { status: 'in_progress', startedAt: new Date() }
  );
  emitTradeUpdate(tradeId.toString(), { status: TRADE_STATUS.VALIDATED });
};

const advanceToPendingApproval = async (tradeId, orgId) => {
  await Trade.findByIdAndUpdate(tradeId, {
    status: TRADE_STATUS.PENDING_APPROVAL,
    'managerApproval.status': 'pending',
  });
  emitTradeUpdate(tradeId.toString(), { status: TRADE_STATUS.PENDING_APPROVAL });
};

const advanceToApproved = async (tradeId, orgId, approverId, notes) => {
  await Trade.findByIdAndUpdate(tradeId, {
    status: TRADE_STATUS.APPROVED,
    approvedAt: new Date(),
    'managerApproval.status': 'approved',
    'managerApproval.approvedBy': approverId,
    'managerApproval.approvedAt': new Date(),
    'managerApproval.notes': notes,
    'complianceApproval.status': 'approved',
  });
  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.COMPLIANCE_CHECK },
    { status: 'completed', completedAt: new Date() }
  );
  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.MANAGER_APPROVAL },
    { status: 'completed', completedAt: new Date(), performedBy: approverId }
  );
  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.EXECUTION },
    { status: 'in_progress', startedAt: new Date() }
  );
  emitTradeUpdate(tradeId.toString(), { status: TRADE_STATUS.APPROVED });

  // Auto-execute (simulate)
  setTimeout(() => executeTrade(tradeId, orgId).catch(() => {}), 2000);
};

const executeTrade = async (tradeId, orgId) => {
  const trade = await Trade.findById(tradeId).populate('portfolioId');
  if (!trade || trade.status !== TRADE_STATUS.APPROVED) return;

  // A connected broker receives the approved order first. Default paper mode
  // returns a deterministic simulated broker fill; live mode is hard-blocked
  // unless explicitly enabled in the server environment.
  const brokerOrder = await require('./broker.service').submitApprovedTrade(trade);

  const executionPrice = await getPrice(trade.symbol) || trade.estimatedPrice;
  const executedAmount = trade.quantity * executionPrice;
  const brokerage = parseFloat((executedAmount * 0.0005).toFixed(2)); // 0.05% brokerage
  const taxes = parseFloat((executedAmount * 0.001).toFixed(2)); // 0.1% taxes

  await Trade.findByIdAndUpdate(tradeId, {
    status: TRADE_STATUS.EXECUTED,
    executedPrice: executionPrice,
    executedAmount,
    brokerage,
    taxes,
    totalCharges: brokerage + taxes,
    netAmount: trade.side === ORDER_SIDE.BUY ? -(executedAmount + brokerage + taxes) : executedAmount - brokerage - taxes,
    executedAt: new Date(),
    'riskApproval.status': 'approved',
    ...(brokerOrder ? { brokerOrderId: brokerOrder.brokerOrderId, brokerStatus: brokerOrder.status } : {}),
  });

  // Update portfolio holdings
  await updateHoldingsAfterExecution(trade, executionPrice);

  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.EXECUTION },
    { status: 'completed', completedAt: new Date() }
  );
  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.SETTLEMENT },
    { status: 'in_progress', startedAt: new Date() }
  );

  emitTradeUpdate(tradeId.toString(), { status: TRADE_STATUS.EXECUTED, executedPrice: executionPrice });

  // Settle after T+1 delay (simulated as immediate)
  setTimeout(() => settleTrade(tradeId).catch(() => {}), 3000);
};

const settleTrade = async (tradeId) => {
  await Trade.findByIdAndUpdate(tradeId, {
    status: TRADE_STATUS.SETTLED,
    settledAt: new Date(),
  });
  await WorkflowStep.findOneAndUpdate(
    { tradeId, step: WORKFLOW_STEP.SETTLEMENT },
    { status: 'completed', completedAt: new Date() }
  );
  emitTradeUpdate(tradeId.toString(), { status: TRADE_STATUS.SETTLED });
};

const updateHoldingsAfterExecution = async (trade, executionPrice) => {
  const existingHolding = await Holding.findOne({ portfolioId: trade.portfolioId, symbol: trade.symbol });

  if (trade.side === ORDER_SIDE.BUY) {
    if (existingHolding) {
      const totalQty = existingHolding.quantity + trade.quantity;
      const newAvgCost = ((existingHolding.averageCost * existingHolding.quantity) + (executionPrice * trade.quantity)) / totalQty;
      await Holding.findByIdAndUpdate(existingHolding._id, {
        quantity: totalQty,
        averageCost: parseFloat(newAvgCost.toFixed(2)),
        lastTransactionDate: new Date(),
        currentPrice: executionPrice,
        currentValue: totalQty * executionPrice,
      });
    } else {
      await Holding.create({
        organizationId: trade.organizationId,
        portfolioId: trade.portfolioId,
        clientId: trade.clientId,
        symbol: trade.symbol,
        name: trade.name || trade.symbol,
        exchange: trade.exchange || 'NSE',
        assetClass: trade.assetClass || 'equity',
        quantity: trade.quantity,
        averageCost: executionPrice,
        currentPrice: executionPrice,
        currentValue: trade.quantity * executionPrice,
        firstPurchaseDate: new Date(),
        lastTransactionDate: new Date(),
      });
    }
    // Deduct cash
    await Portfolio.findByIdAndUpdate(trade.portfolioId, {
      $inc: { cashBalance: -(trade.quantity * executionPrice) },
    });
  } else if (trade.side === ORDER_SIDE.SELL) {
    if (existingHolding) {
      const newQty = existingHolding.quantity - trade.quantity;
      if (newQty <= 0) {
        await Holding.findByIdAndUpdate(existingHolding._id, { quantity: 0, isActive: false, lastTransactionDate: new Date() });
      } else {
        await Holding.findByIdAndUpdate(existingHolding._id, {
          quantity: newQty,
          currentValue: newQty * executionPrice,
          lastTransactionDate: new Date(),
        });
      }
    }
    // Add cash from sale
    await Portfolio.findByIdAndUpdate(trade.portfolioId, {
      $inc: { cashBalance: trade.quantity * executionPrice },
    });
  }
};

/**
 * Manager approves a trade manually
 */
const approveTrade = async (tradeId, managerId, notes) => {
  const trade = await Trade.findById(tradeId);
  if (!trade) throw Object.assign(new Error('Trade not found'), { statusCode: 404 });
  if (trade.status !== TRADE_STATUS.PENDING_APPROVAL) {
    throw Object.assign(new Error(`Cannot approve trade in ${trade.status} status`), { statusCode: 400 });
  }
  await advanceToApproved(tradeId, trade.organizationId, managerId, notes || 'Manager approved');
  return Trade.findById(tradeId);
};

/**
 * Reject a trade
 */
const rejectTrade = async (tradeId, userId, reason) => {
  const trade = await Trade.findById(tradeId);
  if (!trade) throw Object.assign(new Error('Trade not found'), { statusCode: 404 });
  await Trade.findByIdAndUpdate(tradeId, {
    status: TRADE_STATUS.REJECTED,
    rejectedAt: new Date(),
    rejectionReason: reason,
    'managerApproval.status': 'rejected',
    'managerApproval.approvedBy': userId,
    'managerApproval.approvedAt': new Date(),
    'managerApproval.notes': reason,
  });
  emitTradeUpdate(tradeId.toString(), { status: TRADE_STATUS.REJECTED, reason });
  return Trade.findById(tradeId);
};

module.exports = { submitTrade, approveTrade, rejectTrade, advanceToApproved, executeTrade };
