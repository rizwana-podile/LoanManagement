const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    required: true,
    unique: true
  },
  receiptNumber: {
    type: String,
    required: true,
    unique: true
  },
  loan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Loan',
    required: true
  },
  emiSchedule: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'EMISchedule'
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  lateFee: {
    type: Number,
    default: 0,
    min: 0
  },
  totalPaid: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['upi', 'net_banking', 'debit_card', 'credit_card', 'bank_transfer', 'cash'],
    default: 'net_banking'
  },
  status: {
    type: String,
    enum: ['initiated', 'processing', 'successful', 'failed', 'cancelled'],
    default: 'successful'
  },
  paymentDate: {
    type: Date,
    default: Date.now
  },
  gatewayReference: {
    type: String
  },
  recordedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  notes: {
    type: String,
    default: 'EMI Installment Repayment'
  }
}, {
  timestamps: true
});

paymentSchema.index({ customer: 1 });
paymentSchema.index({ loan: 1 });
paymentSchema.index({ paymentDate: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
