const Loan = require('../models/Loan');
const EMISchedule = require('../models/EMISchedule');
const CustomerProfile = require('../models/CustomerProfile');
const { generateAmortizationSchedule } = require('../utils/emiCalculator');
const { checkOverdueInstallments } = require('../services/overdueService');
const { createNotification, notifyRoles } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

// @desc    Get all loans with filtering
// @route   GET /api/loans
// @access  Private
const getLoans = async (req, res) => {
  try {
    const { status, loanType, search, page = 1, limit = 10, customerId } = req.query;

    const query = {};

    if (req.user.role === 'customer') {
      query.customer = req.user._id;
    } else if (customerId) {
      query.customer = customerId;
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (loanType && loanType !== 'all') {
      query.loanType = loanType;
    }

    if (search) {
      query.$or = [
        { loanNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await Loan.countDocuments(query);
    const loans = await Loan.find(query)
      .populate('customer', 'name email phone avatar')
      .populate('loanType', 'name code interestRate')
      .populate('disbursedBy', 'name role')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      loans,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single loan details
// @route   GET /api/loans/:id
// @access  Private
const getLoanById = async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id)
      .populate('customer', 'name email phone avatar')
      .populate('loanType')
      .populate('application')
      .populate('disbursedBy', 'name email role');

    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan not found' });
    }

    // Customer can only view their own loan
    if (req.user.role === 'customer' && loan.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const customerProfile = await CustomerProfile.findOne({ user: loan.customer._id });
    const emiSchedule = await EMISchedule.find({ loan: loan._id }).sort({ emiNumber: 1 });

    res.json({
      success: true,
      loan,
      customerProfile,
      emiSchedule
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Disburse Loan & Generate EMI Schedule (Admin/Finance)
// @route   POST /api/loans/:id/disburse
// @access  Private (Admin, Finance)
const disburseLoan = async (req, res) => {
  try {
    const { disbursementRef, disbursementDate, remarks } = req.body;

    const loan = await Loan.findById(req.params.id)
      .populate('customer')
      .populate('loanType');

    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan not found' });
    }

    if (loan.status === 'active') {
      return res.status(400).json({ success: false, message: 'Loan has already been disbursed and is active' });
    }

    if (loan.status === 'closed' || loan.status === 'cancelled') {
      return res.status(400).json({ success: false, message: `Cannot disburse a ${loan.status} loan` });
    }

    const startDate = disbursementDate ? new Date(disbursementDate) : new Date();
    const endDate = new Date(startDate);
    endDate.setMonth(startDate.getMonth() + loan.tenureMonths);

    const ref = disbursementRef || `DISB-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Generate real reducing-balance amortization schedule
    const { emiAmount, totalInterest, totalPayable, schedule } = generateAmortizationSchedule(
      loan.approvedAmount,
      loan.interestRate,
      loan.tenureMonths,
      startDate
    );

    // Update Loan record
    loan.status = 'active';
    loan.disbursementDate = startDate;
    loan.disbursementRef = ref;
    loan.disbursedBy = req.user._id;
    loan.startDate = startDate;
    loan.endDate = endDate;
    loan.emiAmount = emiAmount;
    loan.totalInterest = totalInterest;
    loan.totalPayable = totalPayable;
    loan.outstandingPrincipal = loan.approvedAmount;
    loan.outstandingInterest = totalInterest;
    loan.totalOutstanding = totalPayable;
    loan.emiCount = loan.tenureMonths;
    await loan.save();

    // Clear any previous schedule if any
    await EMISchedule.deleteMany({ loan: loan._id });

    // Insert new EMI installments into database
    const emiDocs = schedule.map((inst, idx) => ({
      loan: loan._id,
      customer: loan.customer._id,
      emiNumber: inst.emiNumber,
      dueDate: inst.dueDate,
      emiAmount: inst.emiAmount,
      principalComponent: inst.principalComponent,
      interestComponent: inst.interestComponent,
      remainingBalance: inst.remainingBalance,
      paidAmount: 0,
      penaltyAmount: 0,
      status: idx === 0 ? 'due' : 'upcoming'
    }));

    await EMISchedule.insertMany(emiDocs);

    // Notify Customer
    await createNotification({
      recipient: loan.customer._id,
      type: 'loan_disbursed',
      title: 'Loan Disbursed to Your Account',
      message: `Net amount of ₹${loan.netDisbursementAmount.toLocaleString()} has been disbursed for Loan ${loan.loanNumber}. Ref: ${ref}. First EMI is due on ${schedule[0]?.dueDate?.toLocaleDateString()}.`,
      link: `/loans/${loan._id}`
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'LOAN_DISBURSED',
      entity: 'Loan',
      entityId: loan._id,
      description: `Disbursed ₹${loan.netDisbursementAmount.toLocaleString()} for Loan ${loan.loanNumber}. Ref: ${ref}`,
      metadata: { ref, approvedAmount: loan.approvedAmount, emiAmount, totalPayable },
      req
    });

    res.json({
      success: true,
      message: 'Loan successfully disbursed and EMI schedule generated',
      loan,
      firstDueDate: schedule[0]?.dueDate
    });
  } catch (error) {
    console.error('Disbursement error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get EMI schedule for a loan
// @route   GET /api/loans/:id/emi-schedule
// @access  Private
const getLoanEMISchedule = async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id);
    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan not found' });
    }

    if (req.user.role === 'customer' && loan.customer.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const schedule = await EMISchedule.find({ loan: loan._id })
      .populate('paymentRef', 'transactionId receiptNumber paymentMethod paymentDate')
      .sort({ emiNumber: 1 });

    res.json({ success: true, count: schedule.length, schedule });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get loan closure summary & certificate data
// @route   GET /api/loans/:id/closure-summary
// @access  Private
const getClosureSummary = async (req, res) => {
  try {
    const loan = await Loan.findById(req.params.id)
      .populate('customer', 'name email phone')
      .populate('loanType')
      .populate('disbursedBy', 'name');

    if (!loan) {
      return res.status(404).json({ success: false, message: 'Loan not found' });
    }

    if (req.user.role === 'customer' && loan.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const payments = await EMISchedule.find({ loan: loan._id, status: 'paid' }).sort({ emiNumber: 1 });
    const profile = await CustomerProfile.findOne({ user: loan.customer._id });

    res.json({
      success: true,
      closureCertificate: {
        certificateNumber: `NOC-${loan.loanNumber}`,
        loanNumber: loan.loanNumber,
        customerName: loan.customer.name,
        customerEmail: loan.customer.email,
        panNumber: profile?.panNumber || 'N/A',
        loanType: loan.loanType.name,
        principalAmount: loan.approvedAmount,
        totalPaid: loan.totalPaid,
        totalInterestPaid: Math.max(0, loan.totalPaid - loan.approvedAmount),
        closureDate: loan.closedDate || new Date(),
        status: loan.status === 'closed' ? 'FULLY_PAID' : loan.status.toUpperCase(),
        isFullyClosed: loan.status === 'closed',
        paidInstallmentsCount: payments.length,
        totalInstallmentsCount: loan.emiCount,
        issuedBy: 'Apex Global Finance & Lending Corp - Loan Operations Authority'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Trigger Overdue & Penalty Check Engine
// @route   POST /api/loans/check-overdue
// @access  Private (Admin, Finance)
const runOverdueCheck = async (req, res) => {
  try {
    const result = await checkOverdueInstallments();
    res.json({ success: true, message: 'Overdue check completed', result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getLoans,
  getLoanById,
  disburseLoan,
  getLoanEMISchedule,
  getClosureSummary,
  runOverdueCheck
};
