const axios = require('axios');
const crypto = require('crypto');
const Payment = require('../models/Payment');
const Portfolio = require('../models/Portfolio');
const Client = require('../models/Client');

const credentials = () => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = process.env;
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET || !RAZORPAY_KEY_ID.startsWith('rzp_test_')) {
    throw Object.assign(new Error('Razorpay Test Mode is not configured. Set RAZORPAY_KEY_ID (rzp_test_...) and RAZORPAY_KEY_SECRET.'), { statusCode: 503 });
  }
  return { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET };
};

exports.createOrder = async ({ organizationId, userId, clientId, portfolioId, purpose, amount }) => {
  const { RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET } = credentials();
  const client = await Client.findOne({ _id: clientId, organizationId });
  if (!client) throw Object.assign(new Error('Client not found'), { statusCode: 404 });
  if (purpose === 'portfolio_deposit') {
    const portfolio = await Portfolio.findOne({ _id: portfolioId, organizationId, clientId });
    if (!portfolio) throw Object.assign(new Error('Select a portfolio that belongs to this client'), { statusCode: 400 });
  }
  const receipt = `atlas_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  const response = await axios.post('https://api.razorpay.com/v1/orders', {
    amount: Math.round(Number(amount) * 100), currency: 'INR', receipt,
    notes: { clientId: String(clientId), portfolioId: portfolioId ? String(portfolioId) : '', purpose },
  }, { auth: { username: RAZORPAY_KEY_ID, password: RAZORPAY_KEY_SECRET } });
  const order = response.data;
  const payment = await Payment.create({ organizationId, clientId, portfolioId: portfolioId || undefined, createdBy: userId, purpose, amount: Number(amount), receipt, razorpayOrderId: order.id });
  return { payment, order, keyId: RAZORPAY_KEY_ID };
};

exports.verifyPayment = async ({ organizationId, razorpay_order_id, razorpay_payment_id, razorpay_signature }) => {
  const { RAZORPAY_KEY_SECRET } = credentials();
  const payment = await Payment.findOne({ organizationId, razorpayOrderId: razorpay_order_id });
  if (!payment) throw Object.assign(new Error('Payment order not found'), { statusCode: 404 });
  const expected = crypto.createHmac('sha256', RAZORPAY_KEY_SECRET).update(`${razorpay_order_id}|${razorpay_payment_id}`).digest('hex');
  const provided = Buffer.from(razorpay_signature || '');
  if (provided.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(expected), provided)) throw Object.assign(new Error('Invalid Razorpay payment signature'), { statusCode: 400 });
  if (payment.status === 'paid') return payment;
  payment.status = 'paid'; payment.razorpayPaymentId = razorpay_payment_id; payment.razorpaySignature = razorpay_signature; payment.paidAt = new Date(); await payment.save();
  if (payment.purpose === 'portfolio_deposit') await Portfolio.findByIdAndUpdate(payment.portfolioId, { $inc: { cashBalance: payment.amount } });
  return payment;
};
