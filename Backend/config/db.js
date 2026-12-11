// MongoDB connection helpers for runtime and test setup.
const mongoose = require('mongoose');

const connectDB = async (uri = process.env.MONGODB_URI, options = {}) => {
  if (!uri) {
    throw new Error('MONGODB_URI is required');
  }

  return mongoose.connect(uri, options);
};

const disconnectDB = async () => {
  await mongoose.disconnect();
};

module.exports = {
  connectDB,
  disconnectDB,
};
