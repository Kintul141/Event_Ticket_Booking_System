const express = require('express');
const cors = require('cors');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || '*',
  })
);
app.use(express.json());

/**
 * Health check endpoint used for readiness verification and smoke testing.
 */
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'Event Ticket Booking API is running',
  });
});

app.use(notFound);
app.use(errorHandler);

module.exports = app;
