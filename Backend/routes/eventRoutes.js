// Protected event routes for authenticated discovery and admin CRUD operations.
const express = require('express');
const { authenticate, requireAdmin } = require('../middleware/authMiddleware');
const {
  createEventHandler,
  updateEventHandler,
  deleteEventHandler,
} = require('../controllers/eventController');

const router = express.Router();

router.use(authenticate);

router.post('/', requireAdmin, createEventHandler);
router.put('/:id', requireAdmin, updateEventHandler);
router.delete('/:id', requireAdmin, deleteEventHandler);

module.exports = router;
