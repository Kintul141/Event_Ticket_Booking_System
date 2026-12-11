const jwt = require('jsonwebtoken');
const { AuthenticationError } = require('./AppError');

const DEFAULT_EXPIRES_IN = '24h';

/**
 * Resolves the JWT signing secret from environment configuration.
 * @returns {string} Configured JWT secret.
 */
const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET environment variable is not configured');
  }
  return secret;
};

/**
 * Signs a JWT containing user identity and role claims.
 * @param {{ userId: string, role: string }} payload - Token claims.
 * @returns {string} Signed JWT token.
 */
const signToken = (payload) => {
  return jwt.sign(payload, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || DEFAULT_EXPIRES_IN,
  });
};

/**
 * Verifies a JWT and returns its decoded payload.
 * @param {string} token - Raw Bearer token string.
 * @returns {object} Decoded JWT payload.
 */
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
