// Protected event routes for authenticated discovery and admin CRUD operations.
const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const {
  listEventsHandler,
  searchEventsHandler,
  createEventHandler,
  updateEventHandler,
  deleteEventHandler,
  addSeatsHandler,
} = require('../controllers/eventController');
const { bookTicketsHandler } = require('../controllers/bookingController');

const router = express.Router();

router.use(authenticate);

router.get('/', listEventsHandler);
router.get('/search', searchEventsHandler);
router.post('/', requireAdmin, createEventHandler);
router.put('/:id', requireAdmin, updateEventHandler);
router.delete('/:id', requireAdmin, deleteEventHandler);
router.post('/:id/add-seats', requireAdmin, addSeatsHandler);
router.post('/:id/book', bookTicketsHandler);

module.exports = router;
