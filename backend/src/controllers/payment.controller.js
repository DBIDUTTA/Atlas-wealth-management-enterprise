const { apiResponse, errorResponse } = require('../utils/apiResponse');
const { createOrder, verifyPayment } = require('../services/payment.service');

exports.createOrder = async (req, res) => {
  const { clientId, portfolioId, purpose, amount } = req.body;
  if (!clientId || !purpose || !Number.isFinite(Number(amount)) || Number(amount) <= 0) return res.status(400).json(errorResponse('clientId, purpose, and a positive amount are required'));
  const result = await createOrder({ organizationId: req.organizationId, userId: req.user._id, clientId, portfolioId, purpose, amount });
  res.status(201).json(apiResponse(true, 'Razorpay test order created', { keyId: result.keyId, order: result.order, paymentId: result.payment._id }));
};
exports.verify = async (req, res) => res.json(apiResponse(true, 'Payment verified and recorded', await verifyPayment({ organizationId: req.organizationId, ...req.body })));
