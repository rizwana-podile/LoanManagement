const LoanType = require('../models/LoanType');
const { logAudit } = require('../services/auditService');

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

    const existing = await LoanType.findOne({
      $or: [{ name: { $regex: `^${name}$`, $options: 'i' } }, { code: code.toUpperCase() }]
    });
    if (existing) {
      return res.status(400).json({ success: false, message: 'Loan product with this name or code already exists' });
    }

    const loanType = await LoanType.create({
      name,
      code: code.toUpperCase(),
      description,
      minAmount: Number(minAmount),
      maxAmount: Number(maxAmount),
      interestRate: Number(interestRate),
      interestType: interestType || 'reducing',
      minTenure: Number(minTenure),
      maxTenure: Number(maxTenure),
      processingFeeRate: Number(processingFeeRate) || 1.5,
      latePaymentPenaltyRate: Number(latePaymentPenaltyRate) || 2.0,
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

    loanType = await LoanType.findByIdAndUpdate(req.params.id, req.body, {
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
