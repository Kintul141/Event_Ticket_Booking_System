const mongoose = require('mongoose');

/**
 * Connects to MongoDB using the supplied URI or MONGODB_URI from environment.
 * @param {string} [uri=process.env.MONGODB_URI] - MongoDB connection string.
 * @returns {Promise<typeof mongoose>} Active Mongoose connection instance.
 */
const connectDB = async (uri = process.env.MONGODB_URI, options = {}) => {
  if (!uri) {
    throw new Error('MONGODB_URI is required');
  }

  return mongoose.connect(uri, options);
};

/**
 * Closes the active MongoDB connection.
 */
const disconnectDB = async () => {
  await mongoose.disconnect();
};

module.exports = {
  connectDB,
  disconnectDB,
};
