const asyncHandler = require('../utils/asyncHandler');
const { registerUser } = require('../services/authService');

/**
 * Handles POST /api/auth/register.
 */
const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);

  res.status(201).json({
    success: true,
    user,
    token,
  });
});

module.exports = {
  register,
};
