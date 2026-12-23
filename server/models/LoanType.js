const mongoose = require('mongoose');

const loanTypeSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide loan type name'],
    trim: true,
    unique: true
  },
  code: {
    type: String,
    required: true,
    uppercase: true,
    unique: true
  },
  description: {
    type: String,
    required: true
  },
  minAmount: {
    type: Number,
    required: true,
    default: 10000,
    min: 1
  },
  maxAmount: {
    type: Number,
    required: true,
    default: 5000000,
    min: 1
  },
  interestRate: {
    type: Number,
    required: true, // Annual percentage e.g. 10.5
    default: 12.0
  },
  interestType: {
    type: String,
    enum: ['reducing', 'fixed'],
    default: 'reducing'
  },
  minTenure: {
    type: Number, // In months
    required: true,
    default: 6
  },
  maxTenure: {
    type: Number, // In months
    required: true,
    default: 60
  },
  processingFeeRate: {
    type: Number, // Percentage e.g. 1.5%
    default: 1.5,
    min: 0,
    max: 100
  },
  latePaymentPenaltyRate: {
    type: Number, // Monthly penalty percentage on overdue installment e.g. 2.0%
    default: 2.0
  },
  requiredDocuments: [{
    type: String
  }],
  eligibilityCriteria: [{
    type: String
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('LoanType', loanTypeSchema);
