const mongoose = require('mongoose');

const loanSchema = new mongoose.Schema({
  loanNumber: {
    type: String,
    required: true,
    unique: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  application: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LoanApplication',
    required: true
  },
  loanType: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LoanType',
    required: true
  },
  approvedAmount: {
    type: Number,
    required: true,
    min: 1
  },
  interestRate: {
    type: Number, // Annual rate %
    required: true,
    min: 0,
    max: 100
  },
  tenureMonths: {
    type: Number,
    required: true,
    min: 1,
    max: 600
  },
  processingFee: {
    type: Number,
    default: 0,
    min: 0
  },
  netDisbursementAmount: {
    type: Number,
    required: true,
    min: 0
  },
  disbursementDate: {
    type: Date
  },
  disbursementRef: {
    type: String,
    default: ''
  },
  disbursedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  startDate: {
    type: Date
  },
  endDate: {
    type: Date
  },
  emiAmount: {
    type: Number,
    required: true
  },
  totalInterest: {
    type: Number,
    required: true
  },
  totalPayable: {
    type: Number,
    required: true
  },
  outstandingPrincipal: {
    type: Number,
    required: true
  },
  outstandingInterest: {
    type: Number,
    required: true
  },
  totalOutstanding: {
    type: Number,
    required: true
  },
  totalPaid: {
    type: Number,
    default: 0
  },
  totalLateFeePaid: {
    type: Number,
    default: 0
  },
  emiCount: {
    type: Number,
    required: true
  },
  paidEmiCount: {
    type: Number,
    default: 0
  },
  overdueEmiCount: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['approved', 'pending_disbursement', 'active', 'overdue', 'closed', 'defaulted', 'cancelled'],
    default: 'approved'
  },
  closedDate: {
    type: Date
  },
  closureRemarks: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

loanSchema.index({ customer: 1 });
loanSchema.index({ status: 1 });

module.exports = mongoose.model('Loan', loanSchema);
