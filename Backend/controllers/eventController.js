// HTTP request handlers for event management endpoints.
const asyncHandler = require('../utils/asyncHandler');
const {
  createEvent,
  updateEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  addSeatsToEvent,
} = require('../services/eventService');

const listEventsHandler = asyncHandler(async (req, res) => {
  const events = await listEvents(req.query, req.user.role);

  res.status(200).json({
    success: true,
    events,
  });
});

const searchEventsHandler = asyncHandler(async (req, res) => {
  const events = await searchEvents(req.query, req.user.role);

  res.status(200).json({
    success: true,
    events,
  });
});

const createEventHandler = asyncHandler(async (req, res) => {
  const event = await createEvent(req.body, req.user.id);

  res.status(201).json({
    success: true,
    event,
  });
});

const updateEventHandler = asyncHandler(async (req, res) => {
  const event = await updateEvent(req.params.id, req.body);

  res.status(200).json({
    success: true,
    event,
  });
});

const deleteEventHandler = asyncHandler(async (req, res) => {
  const { affectedBookingsCount } = await deleteEvent(req.params.id);

  res.status(200).json({
    success: true,
    affectedBookingsCount,
    message:
      affectedBookingsCount > 0
        ? `Event deleted. ${affectedBookingsCount} booking(s) marked for refund within 2-4 working days.`
        : 'Event deleted successfully',
  });
});

const addSeatsHandler = asyncHandler(async (req, res) => {
  const event = await addSeatsToEvent(req.params.id, req.body);

  res.status(200).json({
    success: true,
    event,
  });
});

module.exports = {
  listEventsHandler,
  searchEventsHandler,
  createEventHandler,
  updateEventHandler,
  deleteEventHandler,
  addSeatsHandler,
};
