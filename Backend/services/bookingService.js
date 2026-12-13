// Booking business logic with atomic seat reservation, price snapshotting, and cancellation guards.
const { Event } = require('../models/Event');
const Booking = require('../models/Booking');
const { roundCurrency, ensureValidObjectId } = require('../utils/validationHelpers');
const {
  ValidationError,
  NotFoundError,
  ForbiddenError,
  ConflictError,
} = require('../utils/AppError');

const parseTicketCount = (payload) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Invalid booking payload');
  }

  const { tickets, quantity } = payload;
  if (tickets !== undefined && quantity !== undefined && tickets !== quantity) {
    throw new ValidationError('Conflicting values provided for tickets and quantity');
  }

  const count = tickets !== undefined ? tickets : quantity;
  if (typeof count !== 'number' || !Number.isInteger(count) || count < 1) {
    throw new ValidationError('tickets must be a whole number of at least 1');
  }

  return count;
};

const diagnoseBookingFailure = async (eventId, now) => {
  const existing = await Event.findById(eventId);
  if (!existing) {
    throw new NotFoundError('Event not found');
  }
  if (existing.dateTime <= now) {
    throw new ValidationError('Cannot book tickets for an event that has already started');
  }
  throw new ConflictError('Insufficient available seats');
};

const bookTickets = async (eventId, userId, payload) => {
  ensureValidObjectId(eventId, 'event ID');
  const tickets = parseTicketCount(payload);
  const now = new Date();

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: eventId,
      seatsAvailable: { $gte: tickets },
      dateTime: { $gt: now },
    },
    { $inc: { seatsAvailable: -tickets } },
    { returnDocument: 'after' }
  );

  if (!updatedEvent) {
    await diagnoseBookingFailure(eventId, now);
  }

  const unitPrice = roundCurrency(updatedEvent.ticketPrice);
  const totalPrice = roundCurrency(unitPrice * tickets);

  try {
    return await Booking.create({
      user: userId,
      event: eventId,
      eventSnapshot: {
        eventCode: updatedEvent.eventCode,
        name: updatedEvent.name,
        venue: updatedEvent.venue,
        category: updatedEvent.category,
        dateTime: updatedEvent.dateTime,
      },
      tickets,
      unitPrice,
      totalPrice,
      status: 'confirmed',
      bookedAt: new Date(),
    });
  } catch (error) {
    await Event.findByIdAndUpdate(eventId, { $inc: { seatsAvailable: tickets } });
    throw error;
  }
};

const getUserBookings = async (userId) => {
  return Booking.find({ user: userId })
    .populate('event', 'eventCode name venue category dateTime ticketPrice seatsAvailable')
    .sort({ bookedAt: -1 });
};

const cancelBooking = async (bookingId, userId) => {
  ensureValidObjectId(bookingId, 'booking ID');

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new NotFoundError('Booking not found');
  }

  if (booking.user.toString() !== userId) {
    throw new ForbiddenError('Only the booking owner can cancel this booking');
  }

  if (booking.status === 'cancelled') {
    throw new ConflictError('Booking is already cancelled');
  }

  const event = await Event.findById(booking.event);
  if (event && event.dateTime <= new Date()) {
    throw new ValidationError('Cannot cancel a booking after the event has started');
  }

  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, user: userId, status: 'confirmed' },
    {
      $set: {
        status: 'cancelled',
        cancellationReason: 'user_cancelled',
        cancelledAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  );

  if (!cancelledBooking) {
    throw new ConflictError('Booking is already cancelled');
  }

  if (event) {
    await Event.findByIdAndUpdate(booking.event, {
      $inc: { seatsAvailable: cancelledBooking.tickets },
    });
  }

  return cancelledBooking;
};

module.exports = {
  bookTickets,
  getUserBookings,
  cancelBooking,
};
