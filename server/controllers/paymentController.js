const crypto = require('crypto');
const Payment = require('../models/Payment');
const EMISchedule = require('../models/EMISchedule');
const Loan = require('../models/Loan');
const { createNotification, notifyRoles } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

const CONFIRMABLE_STATUSES = ['successful', 'failed', 'cancelled'];
const ALLOWED_PAYMENT_METHODS = ['upi', 'net_banking', 'debit_card', 'credit_card', 'bank_transfer', 'cash'];

const generateTxnId = async () => {
  const count = await Payment.countDocuments();
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TXN-${year}-${String(count + 1).padStart(6, '0')}-${suffix}`;
};

const generateReceiptNumber = async () => {
  const count = await Payment.countDocuments();
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `RCP-${year}-${String(count + 1).padStart(6, '0')}-${suffix}`;
};

// @desc    Initiate simulated payment session
// @route   POST /api/payments/initiate
// @access  Private (Customer)
const initiatePayment = async (req, res) => {
  try {
    const { emiId, paymentMethod = 'net_banking' } = req.body;

    const emi = await EMISchedule.findById(emiId).populate('loan');
    if (!emi) {
      return res.status(404).json({ success: false, message: 'EMI installment not found' });
    }

    if (emi.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized' });
    }

    if (emi.status === 'paid') {
      return res.status(400).json({ success: false, message: 'This EMI installment is already paid' });
    }

    const transactionId = await generateTxnId();
    const totalPayable = Math.round((emi.emiAmount + (emi.penaltyAmount || 0)) * 100) / 100;

    res.json({
      success: true,
      transactionId,
      emiId: emi._id,
      emiNumber: emi.emiNumber,
      emiAmount: emi.emiAmount,
      lateFee: emi.penaltyAmount || 0,
      totalPayable,
      loanNumber: emi.loan.loanNumber,
      paymentMethod,
      gatewaySession: {
        sessionId: `GATEWAY-${Math.random().toString(36).substring(2, 12).toUpperCase()}`,
        expiresInSeconds: 600
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Confirm simulated payment
// @route   POST /api/payments/confirm
// @access  Private (Customer or Admin)
const confirmPayment = async (req, res) => {
  try {
    const {
      emiId,
      transactionId,
      paymentMethod = 'net_banking',
      status = 'successful',
      gatewayReference
    } = req.body;

    if (!emiId) {
      return res.status(400).json({ success: false, message: 'emiId is required' });
    }

    if (!CONFIRMABLE_STATUSES.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid payment confirmation status: ${status}` });
    }

    if (!ALLOWED_PAYMENT_METHODS.includes(paymentMethod)) {
      return res.status(400).json({ success: false, message: `Invalid payment method: ${paymentMethod}` });
    }

    const emi = await EMISchedule.findById(emiId).populate({
      path: 'loan',
      populate: { path: 'customer loanType' }
    });

    if (!emi) {
      return res.status(404).json({ success: false, message: 'EMI installment not found' });
    }

    if (req.user.role === 'customer' && emi.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized to confirm payment for another customer' });
    }

    if (emi.status === 'paid') {
      return res.status(400).json({ success: false, message: 'This installment has already been marked as paid' });
    }

    const finalTxnId = transactionId || await generateTxnId();
    const receiptNumber = await generateReceiptNumber();
    const totalPaid = Math.round((emi.emiAmount + (emi.penaltyAmount || 0)) * 100) / 100;

    if (status === 'failed' || status === 'cancelled') {
      const failedPayment = await Payment.create({
        transactionId: finalTxnId,
        receiptNumber,
        loan: emi.loan._id,
        emiSchedule: emi._id,
        customer: emi.customer,
        amount: emi.emiAmount,
        lateFee: emi.penaltyAmount || 0,
        totalPaid: 0,
        paymentMethod,
        status,
        gatewayReference: gatewayReference || 'GW-FAIL',
        notes: `Payment attempt ${status}`
      });

      await createNotification({
        recipient: emi.customer,
        type: 'payment_failed',
        title: 'Payment Transaction Failed',
        message: `Your payment of ₹${totalPaid.toLocaleString()} for EMI #${emi.emiNumber} (${emi.loan.loanNumber}) failed. Please try again.`,
        link: `/loans/${emi.loan._id}`
      });

      return res.status(400).json({
        success: false,
        message: `Payment ${status}. Please retry.`,
        payment: failedPayment
      });
    }

    // Success path
    const payment = await Payment.create({
      transactionId: finalTxnId,
      receiptNumber,
      loan: emi.loan._id,
      emiSchedule: emi._id,
      customer: emi.customer,
      amount: emi.emiAmount,
      lateFee: emi.penaltyAmount || 0,
      totalPaid,
      paymentMethod,
      status: 'successful',
      paymentDate: new Date(),
      gatewayReference: gatewayReference || `SIM-GW-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
      recordedBy: req.user._id,
      notes: `Successful repayment for installment #${emi.emiNumber}`
    });

    // Update EMI Installment
    emi.status = 'paid';
    emi.paidAmount = totalPaid;
    emi.paymentDate = new Date();
    emi.paymentRef = payment._id;
    await emi.save();

    // Update Loan Balances
    const loan = emi.loan;
    loan.outstandingPrincipal = Math.max(0, Math.round((loan.outstandingPrincipal - emi.principalComponent) * 100) / 100);
    loan.outstandingInterest = Math.max(0, Math.round((loan.outstandingInterest - emi.interestComponent) * 100) / 100);
    loan.totalOutstanding = Math.max(0, Math.round((loan.totalOutstanding - emi.emiAmount) * 100) / 100);
    loan.totalPaid = Math.round((loan.totalPaid + emi.emiAmount) * 100) / 100;
    loan.totalLateFeePaid = Math.round((loan.totalLateFeePaid + (emi.penaltyAmount || 0)) * 100) / 100;
    loan.paidEmiCount += 1;

    // Recalculate overdue installments for this loan
    const remainingOverdue = await EMISchedule.countDocuments({
      loan: loan._id,
      status: 'overdue'
    });
    loan.overdueEmiCount = remainingOverdue;

    // Check for Loan Closure
    let loanClosed = false;
    if (loan.paidEmiCount >= loan.emiCount || loan.totalOutstanding <= 0) {
      loan.status = 'closed';
      loan.closedDate = new Date();
      loan.closureRemarks = 'All loan installments paid in full. Account formally closed.';
      loanClosed = true;

      // Notify Customer & Admin of full closure
      await createNotification({
        recipient: loan.customer._id,
        type: 'system_alert',
        title: `Congratulations! Loan Closed (${loan.loanNumber})`,
        message: `Your loan ${loan.loanNumber} has been fully repaid and closed. You can now download your No Dues Certificate.`,
        link: `/loans/${loan._id}`
      });

      await notifyRoles(['admin', 'finance'], {
        type: 'system_alert',
        title: `Loan Fully Closed: ${loan.loanNumber}`,
        message: `Customer ${loan.customer.name} completed all ${loan.emiCount} installments. Loan marked as Closed.`,
        link: `/loans/${loan._id}`
      });
    } else if (remainingOverdue === 0 && loan.status === 'overdue') {
      loan.status = 'active';
    }

    await loan.save();

    // Set next installment as 'due' if it is 'upcoming'
    const nextInstallment = await EMISchedule.findOne({
      loan: loan._id,
      emiNumber: emi.emiNumber + 1,
      status: 'upcoming'
    });
    if (nextInstallment) {
      nextInstallment.status = 'due';
      await nextInstallment.save();
    }

    // Notify Customer of payment receipt
    await createNotification({
      recipient: emi.customer,
      type: 'payment_successful',
      title: `Payment Received: ₹${totalPaid.toLocaleString()}`,
      message: `EMI #${emi.emiNumber} payment received successfully. Receipt: ${receiptNumber}, Txn: ${finalTxnId}.`,
      link: `/loans/${loan._id}`
    });

    // Notify Finance
    await notifyRoles(['finance', 'admin'], {
      type: 'payment_successful',
      title: `EMI Collection: ₹${totalPaid.toLocaleString()}`,
      message: `Received repayment for Loan ${loan.loanNumber} from ${loan.customer.name}. Method: ${paymentMethod.toUpperCase()}.`,
      link: `/loans/${loan._id}`
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'PAYMENT_RECEIVED',
      entity: 'Payment',
      entityId: payment._id,
      description: `Repayment of ₹${totalPaid.toLocaleString()} for Loan ${loan.loanNumber} (EMI #${emi.emiNumber})`,
      metadata: { receiptNumber, transactionId: finalTxnId, loanClosed },
      req
    });

    res.json({
      success: true,
      message: 'Payment completed successfully',
      payment,
      receiptNumber,
      loanClosed,
      outstandingAmount: loan.totalOutstanding
    });
  } catch (error) {
    console.error('Payment confirmation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all payments / transactions ledger
// @route   GET /api/payments
// @access  Private (Admin, Finance)
const getPayments = async (req, res) => {
  try {
    const { status, paymentMethod, search, fromDate, toDate, page = 1, limit = 10 } = req.query;

    const query = {};

    if (status && status !== 'all') query.status = status;
    if (paymentMethod && paymentMethod !== 'all') query.paymentMethod = paymentMethod;

    if (fromDate || toDate) {
      query.paymentDate = {};
      if (fromDate) query.paymentDate.$gte = new Date(fromDate);
      if (toDate) query.paymentDate.$lte = new Date(new Date(toDate).setHours(23, 59, 59, 999));
    }

    if (search && typeof search === 'string') {
      const escapedSearch = search.trim().slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (escapedSearch) {
        query.$or = [
          { transactionId: { $regex: escapedSearch, $options: 'i' } },
          { receiptNumber: { $regex: escapedSearch, $options: 'i' } }
        ];
      }
    }

    const parsedPage = Math.max(1, Number.parseInt(page, 10) || 1);
    const parsedLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 10));

    const total = await Payment.countDocuments(query);
    const payments = await Payment.find(query)
      .populate('customer', 'name email phone')
      .populate('loan', 'loanNumber approvedAmount')
      .populate('emiSchedule', 'emiNumber dueDate')
      .sort({ paymentDate: -1 })
      .skip((parsedPage - 1) * parsedLimit)
      .limit(parsedLimit);

    res.json({
      success: true,
      payments,
      total,
      page: parsedPage,
      pages: Math.ceil(total / parsedLimit)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single payment receipt
// @route   GET /api/payments/:id
// @access  Private
const getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate({
        path: 'loan',
        populate: { path: 'loanType' }
      })
      .populate('emiSchedule');

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment record not found' });
    }

    if (req.user.role === 'customer' && payment.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, payment });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get customer's personal payment history
// @route   GET /api/payments/my-history
// @access  Private (Customer)
const getCustomerPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ customer: req.user._id })
      .populate('loan', 'loanNumber')
      .populate('emiSchedule', 'emiNumber dueDate')
      .sort({ paymentDate: -1 });

    res.json({ success: true, count: payments.length, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  initiatePayment,
  confirmPayment,
  getPayments,
  getPaymentById,
  getCustomerPayments
};
