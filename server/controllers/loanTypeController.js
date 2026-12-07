const LoanType = require('../models/LoanType');
const { logAudit } = require('../services/auditService');
const {
  LOAN_TYPE_UPDATABLE_FIELDS,
  pickAllowedFields,
  escapeRegex,
  validateLoanTypeBounds
} = require('../utils/catalogValidation');

// @desc    Get all loan products
// @route   GET /api/loan-types
// @access  Public / Protected
const getLoanTypes = async (req, res) => {
  try {
    const filter = req.user && ['admin', 'officer', 'finance'].includes(req.user.role)
      ? {}
      : { isActive: true };

    const loanTypes = await LoanType.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, count: loanTypes.length, loanTypes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single loan product
// @route   GET /api/loan-types/:id
// @access  Public / Protected
const getLoanTypeById = async (req, res) => {
  try {
    const loanType = await LoanType.findById(req.params.id);
    if (!loanType) {
      return res.status(404).json({ success: false, message: 'Loan product not found' });
    }
    res.json({ success: true, loanType });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new loan product (Admin)
// @route   POST /api/loan-types
// @access  Private (Admin)
const createLoanType = async (req, res) => {
  try {
    const {
      name,
      code,
      description,
      minAmount,
      maxAmount,
      interestRate,
      interestType,
      minTenure,
      maxTenure,
      processingFeeRate,
      latePaymentPenaltyRate,
      requiredDocuments,
      eligibilityCriteria
    } = req.body;

    if (!name || typeof name !== 'string' || !name.trim() || !code || typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ success: false, message: 'Loan product name and code are required' });
    }

    const trimmedName = name.trim();
    const normalizedCode = code.trim().toUpperCase();

    const parsedProcessingFee = processingFeeRate !== undefined ? Number(processingFeeRate) : 1.5;
    const parsedPenaltyRate = latePaymentPenaltyRate !== undefined ? Number(latePaymentPenaltyRate) : 2.0;

    const boundsError = validateLoanTypeBounds({
      minAmount,
      maxAmount,
      interestRate,
      interestType: interestType || 'reducing',
      minTenure,
      maxTenure,
      processingFeeRate: parsedProcessingFee,
      latePaymentPenaltyRate: parsedPenaltyRate
    });
    if (boundsError) {
      return res.status(400).json({ success: false, message: boundsError });
    }

    const existing = await LoanType.findOne({
      $or: [{ name: { $regex: `^${escapeRegex(trimmedName)}$`, $options: 'i' } }, { code: normalizedCode }]
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Loan product with this name or code already exists' });
    }

    const loanType = await LoanType.create({
      name: trimmedName,
      code: normalizedCode,
      description,
      minAmount: Number(minAmount),
      maxAmount: Number(maxAmount),
      interestRate: Number(interestRate),
      interestType: interestType || 'reducing',
      minTenure: Number(minTenure),
      maxTenure: Number(maxTenure),
      processingFeeRate: parsedProcessingFee,
      latePaymentPenaltyRate: parsedPenaltyRate,
      requiredDocuments: Array.isArray(requiredDocuments) ? requiredDocuments : (requiredDocuments ? [requiredDocuments] : []),
      eligibilityCriteria: Array.isArray(eligibilityCriteria) ? eligibilityCriteria : (eligibilityCriteria ? [eligibilityCriteria] : []),
      isActive: true
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'LOAN_PRODUCT_CREATED',
      entity: 'LoanType',
      entityId: loanType._id,
      description: `Created loan product: ${loanType.name} (${loanType.code})`,
      req
    });

    res.status(201).json({ success: true, loanType });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update loan product (Admin)
// @route   PUT /api/loan-types/:id
// @access  Private (Admin)
const updateLoanType = async (req, res) => {
  try {
    let loanType = await LoanType.findById(req.params.id);
    if (!loanType) {
      return res.status(404).json({ success: false, message: 'Loan product not found' });
    }

    const updates = pickAllowedFields(req.body, LOAN_TYPE_UPDATABLE_FIELDS);
    if (updates.code) updates.code = String(updates.code).trim().toUpperCase();

    const mergedCandidate = {
      minAmount: updates.minAmount !== undefined ? updates.minAmount : loanType.minAmount,
      maxAmount: updates.maxAmount !== undefined ? updates.maxAmount : loanType.maxAmount,
      minTenure: updates.minTenure !== undefined ? updates.minTenure : loanType.minTenure,
      maxTenure: updates.maxTenure !== undefined ? updates.maxTenure : loanType.maxTenure,
      interestRate: updates.interestRate !== undefined ? updates.interestRate : loanType.interestRate,
      interestType: updates.interestType !== undefined ? updates.interestType : loanType.interestType,
      processingFeeRate: updates.processingFeeRate !== undefined ? updates.processingFeeRate : loanType.processingFeeRate,
      latePaymentPenaltyRate: updates.latePaymentPenaltyRate !== undefined ? updates.latePaymentPenaltyRate : loanType.latePaymentPenaltyRate
    };
    const boundsError = validateLoanTypeBounds(mergedCandidate);
    if (boundsError) {
      return res.status(400).json({ success: false, message: boundsError });
    }

    loanType = await LoanType.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    });

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'LOAN_PRODUCT_UPDATED',
      entity: 'LoanType',
      entityId: loanType._id,
      description: `Updated loan product: ${loanType.name}`,
      req
    });

    res.json({ success: true, loanType });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Toggle loan product active status or delete
// @route   DELETE /api/loan-types/:id
// @access  Private (Admin)
const deleteLoanType = async (req, res) => {
  try {
    const loanType = await LoanType.findById(req.params.id);
    if (!loanType) {
      return res.status(404).json({ success: false, message: 'Loan product not found' });
    }

    loanType.isActive = !loanType.isActive;
    await loanType.save();

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'LOAN_PRODUCT_STATUS_TOGGLED',
      entity: 'LoanType',
      entityId: loanType._id,
      description: `Toggled active status for ${loanType.name} to ${loanType.isActive}`,
      req
    });

    res.json({
      success: true,
      message: `Loan product ${loanType.isActive ? 'activated' : 'deactivated'} successfully`,
      loanType
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getLoanTypes,
  getLoanTypeById,
  createLoanType,
  updateLoanType,
  deleteLoanType
};
