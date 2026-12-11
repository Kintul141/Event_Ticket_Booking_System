const os = require('os');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../../config/db');

const DEFAULT_TEST_URI = 'mongodb://127.0.0.1:27017/event_ticket_booking_test';

/**
 * Connects to an isolated test database, guarding against non-test database names.
 */
const connectTestDB = async () => {
  const uri = process.env.MONGODB_URI_TEST || DEFAULT_TEST_URI;
  const dbName = uri.split('/').pop().split('?')[0];

  if (!dbName.toLowerCase().includes('test')) {
    throw new Error(`Refusing to run destructive tests on non-test database: ${dbName}`);
  }

  await connectDB(uri, {
    serverSelectionTimeoutMS: 5000,
    runtimeAdapters: { os },
  });
};

/**
 * Removes all documents from every registered Mongoose collection.
 */
const clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  const deletions = Object.values(collections).map((collection) => collection.deleteMany({}));
  await Promise.all(deletions);
};

/**
 * Drops test collections and closes the Mongoose connection.
 */
const disconnectTestDB = async () => {
  if (mongoose.connection.readyState === 1) {
    await clearTestDB();
    await disconnectDB();
  }
};

module.exports = {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
};
