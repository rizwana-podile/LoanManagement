const crypto = require('crypto');
const LoanApplication = require('../models/LoanApplication');
const LoanType = require('../models/LoanType');
const Loan = require('../models/Loan');
const CustomerProfile = require('../models/CustomerProfile');
const User = require('../models/User');
const { calculateEMI } = require('../utils/emiCalculator');
const {
  validateLoanApplicationTerms,
  resolveApprovalTerms,
  escapeRegex,
  clampPagination
} = require('../utils/applicationValidation');
const { notifyRoles, createNotification } = require('../services/notificationService');
const { logAudit } = require('../services/auditService');

// Helper to generate application number
const generateAppNumber = async () => {
  const count = await LoanApplication.countDocuments();
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LA-${year}-${String(count + 1).padStart(6, '0')}-${suffix}`;
};

// Helper to generate loan number
const generateLoanNumber = async () => {
  const count = await Loan.countDocuments();
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LN-${year}-${String(count + 1).padStart(6, '0')}-${suffix}`;
};

// @desc    Submit new loan application (Customer)
// @route   POST /api/applications
// @access  Private (Customer)
const applyLoan = async (req, res) => {
  try {
    const {
      loanTypeId,
      requestedAmount,
      tenureMonths,
      purpose,
      financialSnapshot,
      employmentSnapshot,
      documents
    } = req.body;

    const loanType = await LoanType.findById(loanTypeId);
    if (!loanType || !loanType.isActive) {
      return res.status(400).json({ success: false, message: 'Invalid or inactive loan product selected' });
    }

    const termCheck = validateLoanApplicationTerms(requestedAmount, tenureMonths, loanType);
    if (!termCheck.valid) {
      return res.status(400).json({
        success: false,
        message: termCheck.message
      });
    }
    const { amount, tenure } = termCheck;

    const applicationNumber = await generateAppNumber();

    const application = await LoanApplication.create({
      applicationNumber,
      customer: req.user._id,
      loanType: loanType._id,
      requestedAmount: amount,
      tenureMonths: tenure,
      purpose: purpose || 'Personal/Financial Requirement',
      financialSnapshot: financialSnapshot || {},
      employmentSnapshot: employmentSnapshot || {},
      documents: Array.isArray(documents) ? documents : [],
      status: 'submitted',
      timeline: [{
        status: 'submitted',
        changedBy: req.user._id,
        note: 'Application submitted by customer',
        timestamp: new Date()
      }]
    });

    // Notify Admin and Loan Officers immediately per Requirement 12
    await notifyRoles(['admin', 'officer'], {
      sender: req.user._id,
      type: 'new_application',
      title: 'New Loan Application Received',
      message: `Customer: ${req.user.name} | Loan Type: ${loanType.name} | Amount: ₹${amount.toLocaleString()} | App ID: ${applicationNumber}`,
      link: `/applications/${application._id}`
    });

    // Notify applicant customer
    await createNotification({
      recipient: req.user._id,
      type: 'new_application',
      title: 'Application Submitted Successfully',
      message: `Your application ${applicationNumber} for ${loanType.name} of ₹${amount.toLocaleString()} has been received and is under review.`,
      link: `/applications/${application._id}`
    });

    // Record audit log
    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'LOAN_APPLICATION_SUBMITTED',
      entity: 'LoanApplication',
      entityId: application._id,
      description: `Submitted loan application ${applicationNumber} for ₹${amount.toLocaleString()}`,
      metadata: { loanTypeId, amount, tenure },
      req
    });

    res.status(201).json({
      success: true,
      message: 'Loan application submitted successfully',
      application
    });
  } catch (error) {
    console.error('Application submission error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get loan applications with filters
// @route   GET /api/applications
// @access  Private
const getApplications = async (req, res) => {
  try {
    const { status, loanType, officerId, search, page = 1, limit = 10, fromDate, toDate } = req.query;

    const query = {};

    // Role restrictions
    if (req.user.role === 'customer') {
      query.customer = req.user._id;
    } else if (req.user.role === 'officer') {
      if (officerId === 'me' || officerId === req.user._id.toString()) {
        query.assignedOfficer = req.user._id;
      }
      // Otherwise officer can view pipeline or assigned
    }

    if (status && status !== 'all') {
      query.status = status;
    }

    if (loanType && loanType !== 'all') {
      query.loanType = loanType;
    }

    if (fromDate || toDate) {
      query.createdAt = {};
      if (fromDate) {
        const parsedFrom = new Date(fromDate);
        if (Number.isNaN(parsedFrom.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid fromDate query parameter' });
        }
        query.createdAt.$gte = parsedFrom;
      }
      if (toDate) {
        const parsedTo = new Date(toDate);
        if (Number.isNaN(parsedTo.getTime())) {
          return res.status(400).json({ success: false, message: 'Invalid toDate query parameter' });
        }
        parsedTo.setHours(23, 59, 59, 999);
        query.createdAt.$lte = parsedTo;
      }
    }

    if (search) {
      const safeSearch = escapeRegex(search);
      if (safeSearch) {
        query.$or = [
          { applicationNumber: { $regex: safeSearch, $options: 'i' } },
          { purpose: { $regex: safeSearch, $options: 'i' } }
        ];
      }
    }

    const { page: safePage, limit: safeLimit, skip } = clampPagination(page, limit);
    const total = await LoanApplication.countDocuments(query);
    const applications = await LoanApplication.find(query)
      .populate('customer', 'name email phone avatar')
      .populate('loanType', 'name code interestRate')
      .populate('assignedOfficer', 'name email employeeId')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit);

    res.json({
      success: true,
      applications,
      total,
      page: safePage,
      pages: Math.ceil(total / safeLimit)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single application details
// @route   GET /api/applications/:id
// @access  Private
const getApplicationById = async (req, res) => {
  try {
    const application = await LoanApplication.findById(req.params.id)
      .populate('customer', 'name email phone avatar')
      .populate('loanType')
      .populate('assignedOfficer', 'name email employeeId department')
      .populate('verificationNotes.officer', 'name email')
      .populate('approvalDetails.decisionBy', 'name email role')
      .populate('timeline.changedBy', 'name role');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    // Customer can only see their own
    if (req.user.role === 'customer' && application.customer._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    // Also get full customer profile for verification review
    const customerProfile = await CustomerProfile.findOne({ user: application.customer._id });

    // Existing loans for applicant
    const existingLoans = await Loan.find({ customer: application.customer._id }).populate('loanType', 'name');

    res.json({
      success: true,
      application,
      customerProfile,
      existingLoans
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Assign application to a Loan Officer (Admin)
// @route   POST /api/applications/:id/assign
// @access  Private (Admin)
const assignOfficer = async (req, res) => {
  try {
    const { officerId } = req.body;
    const application = await LoanApplication.findById(req.params.id).populate('customer', 'name');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const officer = await User.findOne({ _id: officerId, role: { $in: ['officer', 'admin'] } });
    if (!officer) {
      return res.status(400).json({ success: false, message: 'Invalid loan officer selected' });
    }

    application.assignedOfficer = officer._id;
    if (application.status === 'submitted') {
      application.status = 'under_review';
    }

    application.timeline.push({
      status: application.status,
      changedBy: req.user._id,
      note: `Assigned to loan officer: ${officer.name}`,
      timestamp: new Date()
    });

    await application.save();

    // Notify Officer
    await createNotification({
      recipient: officer._id,
      type: 'system_alert',
      title: 'New Application Assigned to You',
      message: `Application ${application.applicationNumber} for ${application.customer?.name} has been assigned to you for verification.`,
      link: `/applications/${application._id}`
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'APPLICATION_ASSIGNED',
      entity: 'LoanApplication',
      entityId: application._id,
      description: `Assigned ${application.applicationNumber} to officer ${officer.name}`,
      req
    });

    res.json({ success: true, application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add verification notes (Officer/Admin)
// @route   POST /api/applications/:id/notes
// @access  Private (Admin, Officer)
const addVerificationNote = async (req, res) => {
  try {
    const { note } = req.body;
    if (!note) {
      return res.status(400).json({ success: false, message: 'Note text is required' });
    }

    const application = await LoanApplication.findById(req.params.id);
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    application.verificationNotes.push({
      note,
      officer: req.user._id,
      createdAt: new Date()
    });

    if (application.status === 'submitted') {
      application.status = 'under_review';
    }

    await application.save();

    res.json({ success: true, verificationNotes: application.verificationNotes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify document within application (Officer/Admin)
// @route   PUT /api/applications/:id/documents/:docId
// @access  Private (Admin, Officer)
const verifyApplicationDocument = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const application = await LoanApplication.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    const doc = application.documents.id(req.params.docId);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    doc.status = status;
    doc.remarks = remarks || '';
    doc.verifiedBy = req.user._id;
    doc.verificationDate = new Date();

    application.timeline.push({
      status: application.status,
      changedBy: req.user._id,
      note: `Document "${doc.name}" marked as ${status}`,
      timestamp: new Date()
    });

    await application.save();

    res.json({ success: true, application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Request additional documents from customer (Officer/Admin)
// @route   POST /api/applications/:id/request-documents
// @access  Private (Admin, Officer)
const requestDocuments = async (req, res) => {
  try {
    const { details } = req.body;
    if (!details) {
      return res.status(400).json({ success: false, message: 'Please specify required documents or details' });
    }

    const application = await LoanApplication.findById(req.params.id).populate('customer', 'name');
    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    application.status = 'documents_required';
    application.requestedDocumentsDetails = details;
    application.timeline.push({
      status: 'documents_required',
      changedBy: req.user._id,
      note: `Additional documents requested: ${details}`,
      timestamp: new Date()
    });

    await application.save();

    await createNotification({
      recipient: application.customer._id,
      type: 'documents_required',
      title: 'Additional Documents Required',
      message: `For your loan application ${application.applicationNumber}, the loan officer requested: "${details}". Please upload them to continue.`,
      link: `/applications/${application._id}`
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'DOCUMENTS_REQUESTED',
      entity: 'LoanApplication',
      entityId: application._id,
      description: `Requested additional documents for ${application.applicationNumber}: ${details}`,
      req
    });

    res.json({ success: true, application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Approve loan application & create Loan record (Admin/Officer)
// @route   POST /api/applications/:id/approve
// @access  Private (Admin, Officer)
const approveApplication = async (req, res) => {
  try {
    const { approvedAmount, interestRate, tenureMonths, remarks } = req.body;
    const application = await LoanApplication.findById(req.params.id)
      .populate('loanType')
      .populate('customer');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (['approved', 'rejected', 'cancelled'].includes(application.status)) {
      return res.status(400).json({ success: false, message: `Application is already ${application.status}` });
    }

    const terms = resolveApprovalTerms({ approvedAmount, interestRate, tenureMonths }, application);
    if (!terms.valid) {
      return res.status(400).json({ success: false, message: terms.message });
    }
    const { finalAmount, finalRate, finalTenure } = terms;

    // Calculate preliminary EMI & fee
    const processingFeeRate = application.loanType.processingFeeRate || 1.5;
    const processingFee = Math.round(finalAmount * (processingFeeRate / 100) * 100) / 100;
    const netDisbursementAmount = finalAmount - processingFee;

    const emiAmount = calculateEMI(finalAmount, finalRate, finalTenure);
    const totalPayable = Math.round(emiAmount * finalTenure * 100) / 100;
    const totalInterest = Math.round((totalPayable - finalAmount) * 100) / 100;

    // Update application
    application.status = 'approved';
    application.approvalDetails = {
      approvedAmount: finalAmount,
      interestRate: finalRate,
      tenureMonths: finalTenure,
      processingFee,
      decisionBy: req.user._id,
      decisionDate: new Date(),
      remarks: remarks || 'Application approved upon verification.'
    };

    application.timeline.push({
      status: 'approved',
      changedBy: req.user._id,
      note: `Approved by ${req.user.name}: ₹${finalAmount.toLocaleString()} @ ${finalRate}% for ${finalTenure} months. Remarks: ${remarks || 'None'}`,
      timestamp: new Date()
    });

    await application.save();

    // Generate unique Loan record in 'pending_disbursement' / 'approved' state
    const loanNumber = await generateLoanNumber();
    const loan = await Loan.create({
      loanNumber,
      customer: application.customer._id,
      application: application._id,
      loanType: application.loanType._id,
      approvedAmount: finalAmount,
      interestRate: finalRate,
      tenureMonths: finalTenure,
      processingFee,
      netDisbursementAmount,
      emiAmount,
      totalInterest,
      totalPayable,
      outstandingPrincipal: finalAmount,
      outstandingInterest: totalInterest,
      totalOutstanding: totalPayable,
      emiCount: finalTenure,
      status: 'approved'
    });

    // Notify Customer
    await createNotification({
      recipient: application.customer._id,
      type: 'application_approved',
      title: 'Congratulations! Loan Application Approved',
      message: `Your loan application ${application.applicationNumber} has been approved for ₹${finalAmount.toLocaleString()}. Loan reference ${loanNumber} is ready for disbursement.`,
      link: `/loans/${loan._id}`
    });

    // Notify Finance team for disbursement queue
    await notifyRoles(['finance', 'admin'], {
      type: 'system_alert',
      title: `Loan Ready for Disbursement: ${loanNumber}`,
      message: `Loan ${loanNumber} for customer ${application.customer.name} (₹${finalAmount.toLocaleString()}) approved and awaiting disbursement.`,
      link: `/loans/${loan._id}`
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'LOAN_APPLICATION_APPROVED',
      entity: 'LoanApplication',
      entityId: application._id,
      description: `Approved application ${application.applicationNumber} -> Created Loan ${loanNumber} for ₹${finalAmount.toLocaleString()}`,
      metadata: { loanId: loan._id, loanNumber, finalAmount, finalRate, finalTenure },
      req
    });

    res.json({
      success: true,
      message: 'Application approved and Loan created successfully',
      application,
      loan
    });
  } catch (error) {
    console.error('Approve application error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject loan application (Admin/Officer)
// @route   POST /api/applications/:id/reject
// @access  Private (Admin, Officer)
const rejectApplication = async (req, res) => {
  try {
    const { reason } = req.body;
    const application = await LoanApplication.findById(req.params.id).populate('customer');

    if (!application) {
      return res.status(404).json({ success: false, message: 'Application not found' });
    }

    if (['approved', 'rejected', 'cancelled'].includes(application.status)) {
      return res.status(400).json({ success: false, message: `Application is already ${application.status}` });
    }

    application.status = 'rejected';
    application.rejectionReason = reason || 'Does not meet current credit underwriting criteria.';
    application.timeline.push({
      status: 'rejected',
      changedBy: req.user._id,
      note: `Rejected by ${req.user.name}. Reason: ${application.rejectionReason}`,
      timestamp: new Date()
    });

    await application.save();

    await createNotification({
      recipient: application.customer._id,
      type: 'application_rejected',
      title: 'Loan Application Update',
      message: `We regret to inform you that application ${application.applicationNumber} was not approved. Reason: ${application.rejectionReason}`,
      link: `/applications/${application._id}`
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'LOAN_APPLICATION_REJECTED',
      entity: 'LoanApplication',
      entityId: application._id,
      description: `Rejected application ${application.applicationNumber}. Reason: ${application.rejectionReason}`,
      req
    });

    res.json({ success: true, message: 'Application rejected', application });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  applyLoan,
  getApplications,
  getApplicationById,
  assignOfficer,
  addVerificationNote,
  verifyApplicationDocument,
  requestDocuments,
  approveApplication,
  rejectApplication
};
