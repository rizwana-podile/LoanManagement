const SupportTicket = require('../models/SupportTicket');
const { notifyRoles, createNotification } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

const generateTicketNumber = async () => {
  const count = await SupportTicket.countDocuments();
  const year = new Date().getFullYear();
  return `TKT-${year}-${String(count + 1).padStart(6, '0')}`;
};

// @desc    Create new support ticket (Customer)
// @route   POST /api/tickets
// @access  Private (Customer)
const createTicket = async (req, res) => {
  try {
    const { subject, category, priority, message } = req.body;

    if (!subject || !message) {
      return res.status(400).json({ success: false, message: 'Subject and message are required' });
    }

    const ticketNumber = await generateTicketNumber();

    const ticket = await SupportTicket.create({
      ticketNumber,
      customer: req.user._id,
      subject,
      category: category || 'general',
      priority: priority || 'medium',
      status: 'open',
      messages: [{
        sender: req.user._id,
        senderRole: req.user.role,
        senderName: req.user.name,
        message,
        createdAt: new Date()
      }]
    });

    // Notify Admin / Support team
    await notifyRoles(['admin', 'officer'], {
      type: 'ticket_update',
      title: `New Support Ticket: ${ticketNumber}`,
      message: `Customer ${req.user.name} submitted a ticket regarding "${subject}".`,
      link: `/support/${ticket._id}`
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'TICKET_CREATED',
      entity: 'SupportTicket',
      entityId: ticket._id,
      description: `Opened ticket ${ticketNumber}: ${subject}`,
      req
    });

    res.status(201).json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get support tickets
// @route   GET /api/tickets
// @access  Private
const getTickets = async (req, res) => {
  try {
    const { status, category, priority, search } = req.query;

    const query = {};

    if (req.user.role === 'customer') {
      query.customer = req.user._id;
    }

    if (status && status !== 'all') query.status = status;
    if (category && category !== 'all') query.category = category;
    if (priority && priority !== 'all') query.priority = priority;

    if (search) {
      query.$or = [
        { ticketNumber: { $regex: search, $options: 'i' } },
        { subject: { $regex: search, $options: 'i' } }
      ];
    }

    const tickets = await SupportTicket.find(query)
      .populate('customer', 'name email phone avatar')
      .populate('assignedTo', 'name')
      .sort({ updatedAt: -1 });

    res.json({ success: true, count: tickets.length, tickets });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get ticket by ID
// @route   GET /api/tickets/:id
// @access  Private
const getTicketById = async (req, res) => {
  try {
    const ticket = await SupportTicket.findById(req.params.id)
      .populate('customer', 'name email phone avatar')
      .populate('assignedTo', 'name email');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    if (req.user.role === 'customer' && ticket.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reply to ticket
// @route   POST /api/tickets/:id/reply
// @access  Private
const replyTicket = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ success: false, message: 'Reply message cannot be empty' });
    }

    const ticket = await SupportTicket.findById(req.params.id).populate('customer');
    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    ticket.messages.push({
      sender: req.user._id,
      senderRole: req.user.role,
      senderName: req.user.name,
      message,
      createdAt: new Date()
    });

    if (req.user.role === 'customer') {
      ticket.status = 'open';
      await notifyRoles(['admin', 'officer'], {
        type: 'ticket_update',
        title: `Customer Reply: Ticket ${ticket.ticketNumber}`,
        message: `${req.user.name} added a message on ticket "${ticket.subject}"`,
        link: `/support/${ticket._id}`
      });
    } else {
      ticket.status = 'waiting_for_customer';
      ticket.assignedTo = req.user._id;
      await createNotification({
        recipient: ticket.customer._id,
        type: 'ticket_update',
        title: `Support Team Response: ${ticket.ticketNumber}`,
        message: `${req.user.name} replied to your inquiry regarding "${ticket.subject}"`,
        link: `/support/${ticket._id}`
      });
    }

    await ticket.save();

    res.json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update ticket status
// @route   PUT /api/tickets/:id/status
// @access  Private (Admin, Officer)
const updateTicketStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const ticket = await SupportTicket.findById(req.params.id).populate('customer');

    if (!ticket) {
      return res.status(404).json({ success: false, message: 'Ticket not found' });
    }

    ticket.status = status;
    await ticket.save();

    await createNotification({
      recipient: ticket.customer._id,
      type: 'ticket_update',
      title: `Ticket Status Updated: ${ticket.ticketNumber}`,
      message: `Your ticket "${ticket.subject}" status is now ${status.toUpperCase()}.`,
      link: `/support/${ticket._id}`
    });

    res.json({ success: true, ticket });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  createTicket,
  getTickets,
  getTicketById,
  replyTicket,
  updateTicketStatus
};
