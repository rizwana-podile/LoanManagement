const mongoose = require('mongoose');

const customerProfileSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  personalInfo: {
    dob: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other', 'prefer_not_to_say'], default: 'male' },
    address: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    maritalStatus: { type: String, enum: ['single', 'married', 'divorced', 'widowed'], default: 'single' }
  },
  employmentInfo: {
    employmentType: { type: String, enum: ['salaried', 'self_employed', 'business_owner', 'freelancer', 'retired'], default: 'salaried' },
    companyName: { type: String, default: '' },
    designation: { type: String, default: '' },
    monthlyIncome: { type: Number, default: 0 },
    workExperienceYears: { type: Number, default: 0 },
    officeAddress: { type: String, default: '' }
  },
  financialInfo: {
    existingLiabilities: { type: Number, default: 0 },
    creditScore: { type: Number, default: 750 },
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    ifscCode: { type: String, default: '' },
    accountHolderName: { type: String, default: '' }
  },
  panNumber: {
    type: String,
    trim: true,
    default: ''
  },
  aadhaarNumber: {
    type: String,
    trim: true,
    default: ''
  },
  documents: [{
    name: { type: String, required: true },
    docType: { type: String, enum: ['identity', 'address', 'income', 'bank_statement', 'pan', 'aadhaar', 'other'], default: 'identity' },
    fileUrl: { type: String, default: '' },
    fileName: { type: String, default: '' },
    uploadDate: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'verified', 'rejected', 'resubmit_required'], default: 'pending' },
    remarks: { type: String, default: '' },
    verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    verificationDate: { type: Date }
  }],
  kycStatus: {
    type: String,
    enum: ['incomplete', 'pending', 'verified', 'rejected'],
    default: 'incomplete'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('CustomerProfile', customerProfileSchema);
