// Fallback middleware for unmatched API routes.
const { NotFoundError } = require('../utils/AppError');

const notFound = (req, res, next) => {
  next(new NotFoundError(`Route not found: ${req.originalUrl}`));
};

module.exports = notFound;
