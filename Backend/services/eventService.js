// Event business logic for admin CRUD, validation, and duplicate eventCode checks.
const mongoose = require('mongoose');
const { Event, EVENT_CATEGORIES } = require('../models/Event');
const Booking = require('../models/Booking');
const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require('../utils/AppError');

const roundPrice = (price) => Math.round(price * 100) / 100;

const ensureValidObjectId = (id, label = 'event ID') => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ValidationError(`Invalid ${label}`);
  }
};

const parseNonEmptyString = (value, fieldName) => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${fieldName} must be a non-empty string`);
  }
  return value.trim();
};

const parseCategory = (value) => {
  const normalized = parseNonEmptyString(value, 'category').toLowerCase();
  if (!EVENT_CATEGORIES.includes(normalized)) {
    throw new ValidationError(`category must be one of: ${EVENT_CATEGORIES.join(', ')}`);
  }
  return normalized;
};

const parseFutureDateTime = (value) => {
  if (typeof value !== 'string' && !(value instanceof Date)) {
    throw new ValidationError('dateTime must be a valid ISO date');
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError('dateTime must be a valid date');
  }
  if (parsed.getTime() <= Date.now()) {
    throw new ValidationError('dateTime must be in the future');
  }
  return parsed;
};

const parseTicketPrice = (value) => {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ValidationError('ticketPrice must be a non-negative number');
  }
  return roundPrice(value);
};

const parseSeatsAvailable = (value) => {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError('seatsAvailable must be a non-negative whole number');
  }
  return value;
};

const FIELD_PARSERS = {
  eventCode: (val) => parseNonEmptyString(val, 'eventCode').toUpperCase(),
  name: (val) => parseNonEmptyString(val, 'name'),
  venue: (val) => parseNonEmptyString(val, 'venue'),
  category: parseCategory,
  dateTime: parseFutureDateTime,
  ticketPrice: parseTicketPrice,
  seatsAvailable: parseSeatsAvailable,
};

const validateEventPayload = (payload, requireAllFields = true) => {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Invalid event payload');
  }

  const parsed = {};
  for (const [field, parser] of Object.entries(FIELD_PARSERS)) {
    if (payload[field] !== undefined) {
      parsed[field] = parser(payload[field]);
    } else if (requireAllFields) {
      throw new ValidationError(`${field} is required`);
    }
  }

  if (!requireAllFields && Object.keys(parsed).length === 0) {
    throw new ValidationError('At least one valid event field is required for update');
  }

  return parsed;
};

const ensureUniqueEventCode = async (eventCode, excludeEventId = null) => {
  const query = excludeEventId
    ? { eventCode, _id: { $ne: excludeEventId } }
    : { eventCode };

  const duplicate = await Event.findOne(query);
  if (duplicate) {
    throw new ConflictError(`An event with eventCode "${eventCode}" already exists`);
  }
};

const createEvent = async (payload, adminUserId) => {
  const data = validateEventPayload(payload, true);
  await ensureUniqueEventCode(data.eventCode);

  return Event.create({
    ...data,
    createdBy: adminUserId,
  });
};

const updateEvent = async (eventId, payload) => {
  ensureValidObjectId(eventId);
  const existing = await Event.findById(eventId);
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  const updates = validateEventPayload(payload, false);
  if (updates.eventCode && updates.eventCode !== existing.eventCode) {
    await ensureUniqueEventCode(updates.eventCode, eventId);
  }

  return Event.findByIdAndUpdate(eventId, updates, {
    returnDocument: 'after',
    runValidators: true,
  });
};

const deleteEvent = async (eventId) => {
  ensureValidObjectId(eventId);
  const existing = await Event.findById(eventId);
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  const hasConfirmedBookings = await Booking.exists({
    event: eventId,
    status: 'confirmed',
  });
  if (hasConfirmedBookings) {
    throw new ConflictError('Cannot delete an event with active confirmed bookings');
  }

  await Event.findByIdAndDelete(eventId);
};

module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
};
