// Authentication business logic for user registration, validation, and login.
const User = require('../models/User');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const {
  AuthenticationError,
  ValidationError,
  ConflictError,
  ForbiddenError,
} = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_NAME_LENGTH = 2;
const MAX_NAME_LENGTH = 100;
const MIN_PASSWORD_LENGTH = 6;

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

const buildAuthResponse = (user) => {
  const token = signToken({
    userId: user._id.toString(),
    role: user.role,
  });

  return {
    user: typeof user.toJSON === 'function' ? user.toJSON() : user,
    token,
  };
};

const validateLoginInput = (payload) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Invalid login payload');
  }

  const { email, password } = payload;

  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new ValidationError('Email and password must be valid strings');
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!EMAIL_REGEX.test(normalizedEmail) || password.length === 0) {
    throw new ValidationError('Please provide a valid email and password');
  }

  return {
    email: normalizedEmail,
    password,
  };
};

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

  return buildAuthResponse(user);
};

const loginUser = async (payload) => {
  const { email, password } = validateLoginInput(payload);

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new AuthenticationError('Invalid email or password');
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AuthenticationError('Invalid email or password');
  }

  return buildAuthResponse(user);
};

module.exports = {
  registerUser,
  loginUser,
};
