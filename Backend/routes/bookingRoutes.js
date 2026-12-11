// Protected booking routes for authenticated users.
const express = require('express');
const { authenticate } = require('../middleware/authMiddleware');
const {
  getMyBookingsHandler,
  cancelBookingHandler,
} = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate);

router.get('/me', getMyBookingsHandler);
router.post('/:id/cancel', cancelBookingHandler);

module.exports = router;
