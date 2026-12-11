const bcrypt = require('bcrypt');

const SALT_ROUNDS = 10;

/**
 * Hashes a plain-text password using bcrypt.
 * @param {string} plainPassword - User's plain-text password.
 * @returns {Promise<string>} Bcrypt password hash.
 */
const hashPassword = async (plainPassword) => {
  return bcrypt.hash(plainPassword, SALT_ROUNDS);
};

/**
 * Verifies a plain-text password against a stored bcrypt hash.
 * @param {string} plainPassword - Candidate plain-text password.
 * @param {string} passwordHash - Stored bcrypt hash.
 * @returns {Promise<boolean>} True if password matches.
 */
const comparePassword = async (plainPassword, passwordHash) => {
  return bcrypt.compare(plainPassword, passwordHash);
};

module.exports = {
  hashPassword,
  comparePassword,
};
