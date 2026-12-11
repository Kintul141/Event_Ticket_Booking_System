// HTTP request handlers for ticket booking, user booking history, and cancellation.
const asyncHandler = require('../utils/asyncHandler');
const {
  bookTickets,
  getUserBookings,
  cancelBooking,
} = require('../services/bookingService');

const bookTicketsHandler = asyncHandler(async (req, res) => {
  const booking = await bookTickets(req.params.id, req.user.id, req.body);

  res.status(201).json({
    success: true,
    booking,
  });
});

const getMyBookingsHandler = asyncHandler(async (req, res) => {
  const bookings = await getUserBookings(req.user.id);

  res.status(200).json({
    success: true,
    bookings,
  });
});

const cancelBookingHandler = asyncHandler(async (req, res) => {
  const booking = await cancelBooking(req.params.id, req.user.id);

  res.status(200).json({
    success: true,
    booking,
  });
});

module.exports = {
  bookTicketsHandler,
  getMyBookingsHandler,
  cancelBookingHandler,
};
