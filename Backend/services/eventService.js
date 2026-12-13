// Event business logic for admin CRUD, upcoming listing, search filtering, and seat additions.
const { Event, EVENT_CATEGORIES } = require('../models/Event');
const Booking = require('../models/Booking');
const { roundCurrency, ensureValidObjectId } = require('../utils/validationHelpers');
const {
  ValidationError,
  NotFoundError,
  ConflictError,
} = require('../utils/AppError');

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const ALLOWED_SEARCH_PARAMS = new Set([
  'name',
  'venue',
  'category',
  'startDate',
  'from',
  'endDate',
  'to',
  'minPrice',
  'maxPrice',
  'includePast',
]);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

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
  return roundCurrency(value);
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
  ensureValidObjectId(eventId, 'event ID');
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
  ensureValidObjectId(eventId, 'event ID');
  const existing = await Event.findById(eventId);
  if (!existing) {
    throw new NotFoundError('Event not found');
  }

  const eventSnapshot = {
    eventCode: existing.eventCode,
    name: existing.name,
    venue: existing.venue,
    category: existing.category,
    dateTime: existing.dateTime,
  };
  const now = new Date();
  const refundMessage = `Event "${existing.name}" has been deleted by the admin. Your refund is in process within 2-4 working days.`;

  const confirmedResult = await Booking.updateMany(
    { event: eventId, status: 'confirmed' },
    {
      $set: {
        status: 'cancelled',
        cancelledAt: now,
        cancellationReason: 'event_deleted',
        refundStatus: 'processing',
        notificationMessage: refundMessage,
        eventSnapshot,
      },
    }
  );

  // Preserve eventSnapshot on bookings that were already cancelled earlier.
  await Booking.updateMany(
    { event: eventId, status: 'cancelled' },
    { $set: { eventSnapshot } }
  );

  await Event.findByIdAndDelete(eventId);

  return {
    deletedEvent: existing,
    affectedBookingsCount: confirmedResult.modifiedCount ?? 0,
  };
};

const parseQueryString = (value, fieldName) => {
  if (typeof value !== 'string') {
    throw new ValidationError(`${fieldName} must be a string`);
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
};

const resolveQueryAlias = (primary, alias, fieldName) => {
  const first = primary !== undefined ? parseQueryString(primary, fieldName) : null;
  const second = alias !== undefined ? parseQueryString(alias, fieldName) : null;

  if (first && second && first !== second) {
    throw new ValidationError(`Conflicting values provided for ${fieldName}`);
  }
  return first || second;
};

const parseQueryNumber = (rawValue, fieldName) => {
  const str = parseQueryString(rawValue, fieldName);
  if (str === null) return null;

  const num = Number(str);
  if (!Number.isFinite(num) || num < 0) {
    throw new ValidationError(`${fieldName} must be a non-negative number`);
  }
  return num;
};

const parseQueryDate = (rawValue, fieldName, isEndBoundary = false) => {
  const str = parseQueryString(rawValue, fieldName);
  if (str === null) return null;

  const normalized =
    isEndBoundary && DATE_ONLY_REGEX.test(str) ? `${str}T23:59:59.999Z` : str;
  const parsed = new Date(normalized);

  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid date`);
  }
  return parsed;
};

const buildSearchFilter = (query = {}, userRole = 'user') => {
  for (const key of Object.keys(query)) {
    if (!ALLOWED_SEARCH_PARAMS.has(key)) {
      throw new ValidationError(`Unsupported search parameter: ${key}`);
    }
  }

  const filter = {};
  const now = new Date();
  const includePast = query.includePast === 'true' && userRole === 'admin';

  if (query.name !== undefined) {
    const name = parseQueryString(query.name, 'name');
    if (name) filter.name = new RegExp(escapeRegex(name), 'i');
  }

  if (query.venue !== undefined) {
    const venue = parseQueryString(query.venue, 'venue');
    if (venue) filter.venue = new RegExp(escapeRegex(venue), 'i');
  }

  if (query.category !== undefined) {
    const category = parseQueryString(query.category, 'category');
    if (category) filter.category = parseCategory(category);
  }

  const minPrice = query.minPrice !== undefined ? parseQueryNumber(query.minPrice, 'minPrice') : null;
  const maxPrice = query.maxPrice !== undefined ? parseQueryNumber(query.maxPrice, 'maxPrice') : null;
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new ValidationError('minPrice cannot exceed maxPrice');
  }
  if (minPrice !== null || maxPrice !== null) {
    filter.ticketPrice = {};
    if (minPrice !== null) filter.ticketPrice.$gte = minPrice;
    if (maxPrice !== null) filter.ticketPrice.$lte = maxPrice;
  }

  const rawStart = resolveQueryAlias(query.startDate, query.from, 'startDate');
  const rawEnd = resolveQueryAlias(query.endDate, query.to, 'endDate');
  const start = rawStart ? parseQueryDate(rawStart, 'startDate', false) : null;
  const end = rawEnd ? parseQueryDate(rawEnd, 'endDate', true) : null;

  if (start && end && start > end) {
    throw new ValidationError('startDate cannot be after endDate');
  }

  filter.dateTime = includePast ? {} : { $gt: now };
  if (start) {
    if (includePast || start > now) {
      filter.dateTime.$gte = start;
      if (!includePast) delete filter.dateTime.$gt;
    }
  }
  if (end) {
    filter.dateTime.$lte = end;
  }

  return filter;
};

const listEvents = async (query = {}, userRole = 'user') => {
  const includePast = query.includePast === 'true' && userRole === 'admin';
  const filter = includePast ? {} : { dateTime: { $gt: new Date() } };

  return Event.find(filter).sort({ dateTime: 1 });
};

const searchEvents = async (query = {}, userRole = 'user') => {
  const filter = buildSearchFilter(query, userRole);
  return Event.find(filter).sort({ dateTime: 1 });
};

const addSeatsToEvent = async (eventId, payload) => {
  ensureValidObjectId(eventId, 'event ID');
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new ValidationError('Invalid seat addition payload');
  }

  const { seats } = payload;
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw new ValidationError('seats must be a positive whole number');
  }

  const updated = await Event.findOneAndUpdate(
    { _id: eventId, dateTime: { $gt: new Date() } },
    { $inc: { seatsAvailable: seats } },
    { returnDocument: 'after', runValidators: true }
  );

  if (!updated) {
    const exists = await Event.exists({ _id: eventId });
    if (!exists) {
      throw new NotFoundError('Event not found');
    }
    throw new ValidationError('Cannot add seats to an event that has already started');
  }

  return updated;
};

module.exports = {
  createEvent,
  updateEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  addSeatsToEvent,
};
