// middleware/auth.js — JWT Authentication Middleware
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { errorResponse } = require('../utils/apiResponse');

/**
 * Protect route — verifies JWT and attaches user to req
 */
const protect = async (req, res, next) => {
  try {
    let token;

    // Bearer token from Authorization header
    if (req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json(errorResponse('Authentication required. Please log in.'));
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Get user from DB
    const user = await User.findById(decoded.id).select('-password -refreshToken');
    if (!user) {
      return res.status(401).json(errorResponse('User no longer exists'));
    }

    if (!user.isActive) {
      return res.status(403).json(errorResponse('Account is deactivated. Contact your administrator.'));
    }

    if (user.isLocked()) {
      return res.status(423).json(errorResponse('Account temporarily locked due to multiple failed login attempts'));
    }

    // Attach to request
    req.user = user;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json(errorResponse('Session expired. Please log in again.', null, 'TOKEN_EXPIRED'));
    }
    return res.status(401).json(errorResponse('Invalid authentication token'));
  }
};

/**
 * Optional auth — attaches user if token present but doesn't block
 */
const optionalAuth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password -refreshToken');
    }
  } catch (err) {
    // Silently ignore — optional auth
  }
  next();
};

module.exports = { protect, optionalAuth };
