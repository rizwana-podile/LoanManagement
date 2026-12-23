const mongoose = require('mongoose');

const emiScheduleSchema = new mongoose.Schema({
  loan: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Loan',
    required: true
  },
  customer: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  emiNumber: {
    type: Number,
    required: true
  },
  dueDate: {
    type: Date,
    required: true
  },
  emiAmount: {
    type: Number,
    required: true
  },
  principalComponent: {
    min: 0,
    type: Number,
    required: true
  },
  interestComponent: {
    min: 0,
    type: Number,
    required: true
  },
  remainingBalance: {
    type: Number,
    required: true
  },
  paidAmount: {
    type: Number,
    default: 0
  },
  penaltyAmount: {
    type: Number,
    default: 0
  },
  daysOverdue: {
    type: Number,
    default: 0
  },
  paymentDate: {
    type: Date
  },
  status: {
    type: String,
    enum: ['upcoming', 'due', 'paid', 'partially_paid', 'overdue', 'waived'],
    default: 'upcoming'
  },
  paymentRef: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Payment'
  }
}, {
  timestamps: true
});

emiScheduleSchema.index({ loan: 1, emiNumber: 1 });
emiScheduleSchema.index({ customer: 1 });
emiScheduleSchema.index({ dueDate: 1 });
emiScheduleSchema.index({ status: 1 });

module.exports = mongoose.model('EMISchedule', emiScheduleSchema);
