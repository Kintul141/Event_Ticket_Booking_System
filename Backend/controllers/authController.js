// HTTP request handlers for user registration and login.
const asyncHandler = require('../utils/asyncHandler');
const { registerUser, loginUser } = require('../services/authService');

const register = asyncHandler(async (req, res) => {
  const { user, token } = await registerUser(req.body);

  res.status(201).json({
    success: true,
    user,
    token,
  });
});

const login = asyncHandler(async (req, res) => {
  const { user, token } = await loginUser(req.body);

  res.status(200).json({
    success: true,
    user,
    token,
  });
});

module.exports = {
  register,
  login,
};
