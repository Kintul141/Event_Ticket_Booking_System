// Shared validation and currency rounding helpers used across services.
const mongoose = require('mongoose');
const { ValidationError } = require('./AppError');

const roundCurrency = (amount) => Math.round(amount * 100) / 100;

const ensureValidObjectId = (id, label = 'ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ValidationError(`Invalid ${label}`);
  }
};

module.exports = {
  roundCurrency,
  ensureValidObjectId,
};
