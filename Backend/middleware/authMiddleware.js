const { AuthenticationError, ForbiddenError } = require('../utils/AppError');
const { verifyToken } = require('../utils/jwt');

/**
 * Verifies the Bearer JWT from the Authorization header and attaches req.user.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AuthenticationError('Authentication token is required'));
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return next(new AuthenticationError('Authentication token is required'));
  }

  try {
    const decoded = verifyToken(token);
    if (!decoded.userId || !decoded.role) {
      return next(new AuthenticationError('Invalid token payload'));
    }

    req.user = {
      id: decoded.userId,
      role: decoded.role,
    };
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Factory middleware restricting route access to one or more authorized roles.
 * @param {...string} allowedRoles - Roles permitted to access the route.
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(new ForbiddenError('Insufficient permissions for this action'));
  }
  return next();
};

const requireAdmin = authorizeRoles('admin');

module.exports = {
  authenticate,
  authorizeRoles,
  requireAdmin,
};
