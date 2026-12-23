const crypto = require('crypto');
const jwt = require('jsonwebtoken');
let devJwtFallback = null;
const resolveJwtSecret = () => {
  const configured = process.env.JWT_SECRET && process.env.JWT_SECRET.trim();
  if (configured) return configured;
  if (process.env.NODE_ENV === 'production') throw new Error('JWT_SECRET must be set in production.');
  if (!devJwtFallback) devJwtFallback = crypto.randomBytes(32).toString('hex');
  return devJwtFallback;
};
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (req.headers && typeof req.headers.authorization === 'string') {
    const parts = req.headers.authorization.trim().split(/\s+/);
    if (parts.length === 2 && parts[0].toLowerCase() === 'bearer') token = parts[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token missing. Access denied.'
    });
  }

  try {
    const decoded = jwt.verify(token, resolveJwtSecret(), { algorithms: ['HS256'] });
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.'
      });
    }

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been suspended or deactivated. Contact administration.'
      });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication session.'
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: User role '${req.user.role}' is not authorized to access this resource.`
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
