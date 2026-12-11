const { NotFoundError } = require('../utils/AppError');

/**
 * Handles requests that do not match any registered route.
 */
const notFound = (req, res, next) => {
  next(new NotFoundError(`Route not found: ${req.originalUrl}`));
};

module.exports = notFound;
