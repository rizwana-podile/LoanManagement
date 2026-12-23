const mongoose = require('mongoose');

const loanApplicationSchema = new mongoose.Schema({
  applicationNumber: {
    type: String,
    required: true,
    unique: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  loanType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LoanType',
    required: true
  },
  requestedAmount: {
    type: Number,
    required: true,
    min: 1
  },
  tenureMonths: {
    type: Number,
    required: true,
    min: 1,
    max: 600
  },
  purpose: {
    type: String,
    required: true
  },
  financialSnapshot: {
    monthlyIncome: Number,
    existingLiabilities: Number,
    creditScore: Number,
    bankAccount: String,
    bankName: String,
    ifscCode: String
  },
  employmentSnapshot: {
    employmentType: String,
    companyName: String,
    designation: String,
    workExperienceYears: Number
  },
  documents: [{
    name: String,
    docType: {
      type: String,
      enum: ['identity', 'address', 'income', 'bank_statement', 'pan', 'aadhaar', 'other'],
      default: 'identity'
    },
    fileUrl: String,
    fileName: String,
    uploadDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected', 'resubmit_required'],
      default: 'pending'
    },
    remarks: { type: String, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verificationDate: Date
  }],
  status: {
    type: String,
    enum: ['draft', 'submitted', 'under_review', 'documents_required', 'verification_pending', 'approved', 'rejected', 'cancelled'],
    default: 'submitted'
  },
  assignedOfficer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  verificationNotes: [{
    note: { type: String, required: true },
    officer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    createdAt: { type: Date, default: Date.now }
  }],
  approvalDetails: {
    approvedAmount: Number,
    interestRate: Number,
    tenureMonths: Number,
    processingFee: Number,
    decisionBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    decisionDate: Date,
    remarks: String
  },
  rejectionReason: {
    type: String
  },
  requestedDocumentsDetails: {
    type: String
  },
  timeline: [{
    status: String,
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    note: String,
    timestamp: { type: Date, default: Date.now }
  }]
}, {
  timestamps: true
});

loanApplicationSchema.index({ customer: 1 });
loanApplicationSchema.index({ status: 1 });
loanApplicationSchema.index({ assignedOfficer: 1 });

module.exports = mongoose.model('LoanApplication', loanApplicationSchema);
