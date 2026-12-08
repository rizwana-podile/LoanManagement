const mongoose = require('mongoose');
const CustomerProfile = require('../models/CustomerProfile');
const User = require('../models/User');
const Loan = require('../models/Loan');
const LoanApplication = require('../models/LoanApplication');
const { logAudit } = require('../services/auditService');
const { createNotification } = require('../services/notificationService');

const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const AADHAAR_REGEX = /^\d{12}$/;

function toPlainObject(val) {
  if (!val || typeof val !== 'object') return {};
  return typeof val.toObject === 'function' ? val.toObject() : { ...val };
}

function validateKycIds(panNumber, aadhaarNumber) {
  if (panNumber !== undefined && panNumber !== null && String(panNumber).trim() !== '') {
    const cleanPan = String(panNumber).trim().toUpperCase();
    if (!PAN_REGEX.test(cleanPan)) {
      return { error: 'Invalid PAN number format (expected e.g. ABCDE1234F)' };
    }
  }
  if (aadhaarNumber !== undefined && aadhaarNumber !== null && String(aadhaarNumber).trim() !== '') {
    const cleanAadhaar = String(aadhaarNumber).replace(/[\s-]/g, '');
    if (!AADHAAR_REGEX.test(cleanAadhaar)) {
      return { error: 'Invalid Aadhaar number format (expected 12 digits)' };
    }
  }
  return { error: null };
}

// @desc    Get customer profile
// @route   GET /api/customers/profile
// @access  Private (Customer or Staff)
const getProfile = async (req, res) => {
  try {
    const userId = req.query.userId || req.user._id;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ success: false, message: 'Invalid user ID format' });
    }

    // Only staff can view other users' profiles
    if (userId.toString() !== req.user._id.toString() && req.user.role === 'customer') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    let profile = await CustomerProfile.findOne({ user: userId }).populate('user', 'name email phone avatar status');
    if (!profile) {
      profile = await CustomerProfile.create({
        user: userId,
        personalInfo: {},
        employmentInfo: {},
        financialInfo: {},
        kycStatus: 'incomplete'
      });
      profile = await profile.populate('user', 'name email phone avatar status');
    }

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update customer profile
// @route   PUT /api/customers/profile
// @access  Private (Customer)
const updateProfile = async (req, res) => {
  try {
    const {
      personalInfo,
      employmentInfo,
      financialInfo,
      panNumber,
      aadhaarNumber
    } = req.body;

    const kycCheck = validateKycIds(panNumber, aadhaarNumber);
    if (kycCheck.error) {
      return res.status(400).json({ success: false, message: kycCheck.error });
    }

    let profile = await CustomerProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new CustomerProfile({ user: req.user._id });
    }

    if (personalInfo && typeof personalInfo === 'object' && !Array.isArray(personalInfo)) {
      profile.personalInfo = { ...toPlainObject(profile.personalInfo), ...personalInfo };
    }
    if (employmentInfo && typeof employmentInfo === 'object' && !Array.isArray(employmentInfo)) {
      profile.employmentInfo = { ...toPlainObject(profile.employmentInfo), ...employmentInfo };
    }
    if (financialInfo && typeof financialInfo === 'object' && !Array.isArray(financialInfo)) {
      profile.financialInfo = { ...toPlainObject(profile.financialInfo), ...financialInfo };
    }
    if (panNumber) profile.panNumber = String(panNumber).trim().toUpperCase();
    if (aadhaarNumber) profile.aadhaarNumber = String(aadhaarNumber).replace(/[\s-]/g, '');

    // Determine KYC completeness
    if (profile.panNumber && profile.personalInfo?.address && profile.employmentInfo?.monthlyIncome > 0) {
      if (profile.kycStatus === 'incomplete') {
        profile.kycStatus = 'pending';
      }
    }

    await profile.save();

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'CUSTOMER_PROFILE_UPDATED',
      entity: 'CustomerProfile',
      entityId: profile._id,
      description: 'Customer updated profile details',
      req
    });

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Upload / attach customer document
// @route   POST /api/customers/documents
// @access  Private (Customer)
const uploadDocument = async (req, res) => {
  try {
    const { name, docType, fileUrl, fileName } = req.body;

    if (!name || !fileUrl) {
      return res.status(400).json({ success: false, message: 'Document name and file data are required' });
    }

    let profile = await CustomerProfile.findOne({ user: req.user._id });
    if (!profile) {
      profile = new CustomerProfile({ user: req.user._id });
    }

    // Check if doc with same type exists; if so, update it
    const existingIndex = profile.documents.findIndex(d => d.docType === docType);
    if (existingIndex >= 0) {
      profile.documents[existingIndex].name = name;
      profile.documents[existingIndex].fileUrl = fileUrl;
      profile.documents[existingIndex].fileName = fileName || name;
      profile.documents[existingIndex].uploadDate = new Date();
      profile.documents[existingIndex].status = 'pending';
      profile.documents[existingIndex].remarks = '';
    } else {
      profile.documents.push({
        name,
        docType: docType || 'identity',
        fileUrl,
        fileName: fileName || name,
        uploadDate: new Date(),
        status: 'pending'
      });
    }

    profile.kycStatus = 'pending';
    await profile.save();

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'DOCUMENT_UPLOADED',
      entity: 'CustomerProfile',
      entityId: profile._id,
      description: `Uploaded document: ${name} (${docType})`,
      req
    });

    res.json({ success: true, documents: profile.documents });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get all customers (Admin / Officer)
// @route   GET /api/customers
// @access  Private (Admin, Officer, Finance)
const getAllCustomers = async (req, res) => {
  try {
    const { search, kycStatus, page = 1, limit = 10 } = req.query;

    let userQuery = { role: 'customer' };
    if (search) {
      userQuery.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }

    const totalUsers = await User.countDocuments(userQuery);
    const users = await User.find(userQuery)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    // Attach profile info
    const customerData = await Promise.all(
      users.map(async (user) => {
        const profile = await CustomerProfile.findOne({ user: user._id });
        const loanStats = await Loan.aggregate([
          { $match: { customer: user._id } },
          {
            $group: {
              _id: null,
              totalLoans: { $sum: 1 },
              activeLoans: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
              totalOutstanding: { $sum: '$totalOutstanding' }
            }
          }
        ]);

        return {
          user,
          profile,
          loanStats: loanStats[0] || { totalLoans: 0, activeLoans: 0, totalOutstanding: 0 }
        };
      })
    );

    // Apply KYC filter in memory if passed
    const filtered = kycStatus
      ? customerData.filter(c => c.profile?.kycStatus === kycStatus)
      : customerData;

    res.json({
      success: true,
      customers: filtered,
      total: totalUsers,
      page: Number(page),
      pages: Math.ceil(totalUsers / limit)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get customer by ID with loans & applications
// @route   GET /api/customers/:id
// @access  Private (Admin, Officer, Finance)
const getCustomerById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    const profile = await CustomerProfile.findOne({ user: user._id });
    const applications = await LoanApplication.find({ customer: user._id }).populate('loanType').sort({ createdAt: -1 });
    const loans = await Loan.find({ customer: user._id }).populate('loanType').sort({ createdAt: -1 });

    res.json({
      success: true,
      customer: user,
      profile,
      applications,
      loans
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Verify or reject customer KYC document
// @route   PUT /api/customers/:id/documents/:docId
// @access  Private (Admin, Officer)
const verifyKycDocument = async (req, res) => {
  try {
    const { status, remarks } = req.body;
    const profile = await CustomerProfile.findOne({ user: req.params.id });

    if (!profile) {
      return res.status(404).json({ success: false, message: 'Profile not found' });
    }

    const doc = profile.documents.id(req.params.docId);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    doc.status = status;
    doc.remarks = remarks || '';
    doc.verifiedBy = req.user._id;
    doc.verificationDate = new Date();

    // Check overall KYC status
    const allVerified = profile.documents.every(d => d.status === 'verified');
    const hasRejected = profile.documents.some(d => d.status === 'rejected' || d.status === 'resubmit_required');

    if (hasRejected) {
      profile.kycStatus = 'rejected';
    } else if (allVerified && profile.documents.length >= 2) {
      profile.kycStatus = 'verified';
    }

    await profile.save();

    await createNotification({
      recipient: profile.user,
      type: status === 'verified' ? 'documents_verified' : 'documents_required',
      title: `Document Verification: ${doc.name}`,
      message: status === 'verified' 
        ? `Your document "${doc.name}" has been verified.` 
        : `Your document "${doc.name}" was ${status}. Remark: ${remarks || 'None'}`,
      link: '/profile'
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'DOCUMENT_VERIFIED',
      entity: 'CustomerProfile',
      entityId: profile._id,
      description: `Document "${doc.name}" status changed to ${status} by ${req.user.name}`,
      req
    });

    res.json({ success: true, profile });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getProfile,
  updateProfile,
  uploadDocument,
  getAllCustomers,
  getCustomerById,
  verifyKycDocument,
  _helpers: { validateKycIds, toPlainObject }
};
