/**
 * Wraps an async Express route/controller handler and forwards errors to next().
 * @param {Function} fn - Async Express handler (req, res, next).
 * @returns {Function} Wrapped Express middleware function.
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
