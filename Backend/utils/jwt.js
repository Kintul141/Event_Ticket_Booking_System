// JWT signing and verification helpers for user authentication.
const jwt = require('jsonwebtoken');
const { AuthenticationError } = require('./AppError');

const DEFAULT_EXPIRES_IN = '24h';

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

const signToken = (payload) => {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || DEFAULT_EXPIRES_IN,
  });
};

const verifyToken = (token) => {
  try {
    return jwt.verify(token, getJwtSecret());
  } catch (error) {
    throw new AuthenticationError('Invalid or expired token');
  }
};

module.exports = {
  signToken,
  verifyToken,
};
