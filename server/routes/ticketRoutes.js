const express = require('express');
const router = express.Router();
const {
  createTicket,
  getTickets,
  getTicketById,
  replyTicket,
  updateTicketStatus
} = require('../controllers/ticketController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, createTicket);
router.get('/', protect, getTickets);
router.get('/:id', protect, getTicketById);
router.post('/:id/reply', protect, replyTicket);
router.put('/:id/status', protect, authorize('admin', 'officer'), updateTicketStatus);

module.exports = router;
