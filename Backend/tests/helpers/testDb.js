// Isolated test database lifecycle helpers for Jest integration suites.
const os = require('os');
const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../../config/db');

const DEFAULT_TEST_URI = 'mongodb://127.0.0.1:27017/event_ticket_booking_test';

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

const clearTestDB = async () => {
  const collections = mongoose.connection.collections;
  const deletions = Object.values(collections).map((collection) => collection.deleteMany({}));
  await Promise.all(deletions);
};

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
