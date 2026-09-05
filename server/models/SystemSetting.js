const mongoose = require('mongoose');

const systemSettingSchema = new mongoose.Schema({
  companyName: {
    type: String,
    default: 'Apex Global Finance & Lending Corp'
  },
  tagline: {
    type: String,
    default: 'Next-Generation Lending & Financial Solutions'
  },
  currency: {
    type: String,
    default: 'INR'
  },
  currencySymbol: {
    type: String,
    default: '₹'
  },
  defaultInterestRate: {
    type: Number,
    default: 12.0
  },
  defaultPenaltyRate: {
    type: Number,
    default: 2.0 // 2% per month overdue
  },
  defaultProcessingFeeRate: {
    type: Number,
    default: 1.5
  },
  emiReminderDays: {
    type: Number,
    default: 5
  },
  emailNotifications: {
    type: Boolean,
    default: true
  },
  contactEmail: {
    type: String,
    default: 'support@apexfinance.com'
  },
  contactPhone: {
    type: String,
    default: '+91 1800 123 4567'
  },
  address: {
    type: String,
    default: 'Tower 4, Financial District, Tech Park, Cyber City'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('SystemSetting', systemSettingSchema);
