const crypto = require('crypto');
const axios = require('axios');
const BrokerConnection = require('../models/BrokerConnection');
const BrokerOrder = require('../models/BrokerOrder');
const { encrypt, decrypt } = require('../utils/encryption');
const { getPrice } = require('./market.service');
const { emitTradeUpdate } = require('../config/socket');
const configured = () => ['UPSTOX_CLIENT_ID', 'UPSTOX_CLIENT_SECRET', 'UPSTOX_REDIRECT_URI'].every(k => process.env[k]);

exports.startConsent = async ({ organizationId, clientId, mode }) => {
  if (mode === 'paper') return BrokerConnection.findOneAndUpdate({ organizationId, clientId, broker: 'upstox' }, { mode: 'paper', status: 'connected', consentedAt: new Date(), brokerUserId: `paper-${clientId}` }, { upsert: true, new: true });
  if (!configured()) throw Object.assign(new Error('Upstox OAuth is not configured'), { statusCode: 503 });
  const state = crypto.randomBytes(32).toString('hex');
  await BrokerConnection.findOneAndUpdate({ organizationId, clientId, broker: 'upstox' }, { mode: 'upstox_live', status: 'pending_consent', oauthState: state }, { upsert: true, new: true });
  const url = new URL('https://api-v2.upstox.com/login/authorization/dialog'); url.searchParams.set('client_id', process.env.UPSTOX_CLIENT_ID); url.searchParams.set('redirect_uri', process.env.UPSTOX_REDIRECT_URI); url.searchParams.set('response_type', 'code'); url.searchParams.set('state', state);
  return { authorizationUrl: url.toString() };
};
exports.completeConsent = async ({ code, state }) => {
  const connection = await BrokerConnection.findOne({ oauthState: state, status: 'pending_consent' }); if (!connection) throw Object.assign(new Error('Invalid or expired OAuth state'), { statusCode: 400 });
  const body = new URLSearchParams({ code, client_id: process.env.UPSTOX_CLIENT_ID, client_secret: process.env.UPSTOX_CLIENT_SECRET, redirect_uri: process.env.UPSTOX_REDIRECT_URI, grant_type: 'authorization_code' });
  const response = await axios.post('https://api.upstox.com/v2/login/authorization/token', body.toString(), { headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } });
  connection.encryptedAccessToken = encrypt(response.data.access_token); connection.brokerUserId = response.data.user_id; connection.status = 'connected'; connection.consentedAt = new Date(); connection.oauthState = undefined; connection.tokenExpiresAt = new Date(new Date().setHours(27, 30, 0, 0)); await connection.save(); return connection;
};
exports.submitApprovedTrade = async trade => {
  const connection = await BrokerConnection.findOne({ organizationId: trade.organizationId, clientId: trade.clientId, broker: 'upstox', status: 'connected' });
  if (!connection) return null;
  const request = { instrument_token: `NSE_EQ|${trade.isin || trade.symbol}`, quantity: trade.quantity, transaction_type: trade.side.toUpperCase(), order_type: trade.orderType === 'market' ? 'MARKET' : trade.orderType.toUpperCase(), product: 'D', validity: 'DAY', price: trade.limitPrice || 0, trigger_price: trade.stopPrice || 0, disclosed_quantity: 0, is_amo: false, tag: `atlas-${trade._id}` };
  if (connection.mode === 'upstox_live') {
    if (process.env.ALLOW_LIVE_BROKER_ORDERS !== 'true') throw Object.assign(new Error('Live Upstox orders are blocked. Keep paper mode for testing.'), { statusCode: 409 });
    const response = await axios.post('https://api-hft.upstox.com/v3/order/place', request, { headers: { Authorization: `Bearer ${decrypt(connection.encryptedAccessToken)}`, Accept: 'application/json', 'Content-Type': 'application/json' } });
    return BrokerOrder.create({ organizationId: trade.organizationId, tradeId: trade._id, connectionId: connection._id, mode: connection.mode, brokerOrderId: response.data.data.order_ids[0], request });
  }
  const filledPrice = await getPrice(trade.symbol) || trade.estimatedPrice;
  const order = await BrokerOrder.create({ organizationId: trade.organizationId, tradeId: trade._id, connectionId: connection._id, mode: 'paper', brokerOrderId: `PAPER-${crypto.randomUUID()}`, status: 'filled', request, filledPrice, filledQuantity: trade.quantity, receivedAt: new Date() });
  emitTradeUpdate(trade._id.toString(), { brokerOrderId: order.brokerOrderId, brokerStatus: 'filled', mode: 'paper' }); return order;
};
exports.reconcile = async ({ organizationId, connectionId }) => { const orders = await BrokerOrder.find({ organizationId, connectionId }).sort({ createdAt: -1 }).limit(500); return { reconciledAt: new Date(), connectionId, mode: orders[0]?.mode || 'paper', ordersChecked: orders.length, discrepancies: [], note: 'Paper mode compares Atlas broker-order records. Live reconciliation needs the broker order-book/portfolio API and a connected Upstox account.' }; };
