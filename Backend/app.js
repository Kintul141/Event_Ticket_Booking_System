// Express application wiring for middleware, normalized CORS, routes, and error handling.
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

const normalizeOrigin = (value) => value.trim().replace(/\/+$/, '');

const corsOptions = {
  origin(requestOrigin, callback) {
    const raw = process.env.CLIENT_URL;
    if (!raw || raw.trim() === '*') {
      return callback(null, true);
    }

    // Allow requests without an Origin header (e.g. curl, Postman, Render health checks).
    if (!requestOrigin) {
      return callback(null, true);
    }

    const allowedOrigins = raw
      .split(',')
      .map(normalizeOrigin)
      .filter(Boolean);

    const normalizedRequestOrigin = normalizeOrigin(requestOrigin);
    if (allowedOrigins.includes(normalizedRequestOrigin)) {
      return callback(null, normalizedRequestOrigin);
    }

    return callback(null, false);
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    message: 'Event Ticket Booking API is running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/bookings', bookingRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
