// routes/order.routes.js
const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { enforceTenant } = require('../middleware/tenant');
const { isAdvisorOrAbove } = require('../middleware/rbac');
const Trade = require('../models/Trade');
const { apiResponse } = require('../utils/apiResponse');

router.use(protect, enforceTenant);

// Orders are trades — expose as convenience endpoint
router.get('/', isAdvisorOrAbove, async (req, res) => {
  const filter = { organizationId: req.organizationId };
  if (req.query.status) filter.status = req.query.status;
  const orders = await Trade.find(filter).sort({ createdAt: -1 }).limit(50).populate('portfolioId', 'name');
  res.json(apiResponse(true, 'Orders', orders));
});

module.exports = router;
