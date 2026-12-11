const User = require('../models/User');
const { hashPassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const {
  ValidationError,
  ConflictError,
  ForbiddenError,
} = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 6;

/**
 * Validates and normalizes registration payload while rejecting role escalation and non-string inputs.
 * @param {object} payload - Raw registration input.
 * @returns {{ name: string, email: string, password: string }} Sanitized fields.
 */
const validateRegistrationInput = (payload) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Invalid registration payload');
  }

  const { name, email, password, role } = payload;

  if (role !== undefined && role !== 'user') {
    throw new ForbiddenError('Public registration cannot assign elevated privileges');
  }

  if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
    throw new ValidationError('Name, email, and password must be valid strings');
  }

  const trimmedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  if (trimmedName.length < MIN_NAME_LENGTH || trimmedName.length > MAX_NAME_LENGTH) {
    throw new ValidationError(`Name must be between ${MIN_NAME_LENGTH} and ${MAX_NAME_LENGTH} characters`);
  }

  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw new ValidationError('Please provide a valid email address');
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  return {
    name: trimmedName,
    email: normalizedEmail,
    password,
  };
};

/**
 * Registers a standard user account with bcrypt hashing and returns safe user details + JWT.
 * @param {object} payload - Registration payload ({ name, email, password }).
 * @returns {Promise<{ user: object, token: string }>} Created user and JWT token.
 */
const registerUser = async (payload) => {
  const { name, email, password } = validateRegistrationInput(payload);

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'user',
  });

  const token = signToken({
    userId: user._id.toString(),
    role: user.role,
  });

  return {
    user: typeof user.toJSON === 'function' ? user.toJSON() : user,
    token,
  };
};

module.exports = {
  registerUser,
};
