// HTTP request handlers for event management endpoints.
const asyncHandler = require('../utils/asyncHandler');
const {
  createEvent,
  updateEvent,
  deleteEvent,
} = require('../services/eventService');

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
  await deleteEvent(req.params.id);

  res.status(200).json({
    success: true,
    message: 'Event deleted successfully',
  });
});

module.exports = {
  createEventHandler,
  updateEventHandler,
  deleteEventHandler,
};
