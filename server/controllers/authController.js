const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const CustomerProfile = require('../models/CustomerProfile');
const { logAudit } = require('../services/auditService');

const hashResetToken = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'lms_super_secret_jwt_key_2026_finance_secure', {
    expiresIn: process.env.JWT_EXPIRE || '30d'
  });
};

// @desc    Register a new customer or user
// @route   POST /api/auth/register
// @access  Public
const register = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      password,
      role = 'customer',
      dob,
      gender,
      address,
      city,
      state,
      pincode,
      employmentType,
      companyName,
      monthlyIncome,
      panNumber,
      aadhaarNumber
    } = req.body;

    const userExists = await User.findOne({ email: email.toLowerCase() });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User with this email already exists' });
    }

    // Role restrictions: regular registration is customer only
    const assignedRole = ['admin', 'officer', 'finance'].includes(role) && req.user && req.user.role === 'admin' 
      ? role 
      : 'customer';

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      phone,
      password,
      role: assignedRole,
      status: 'active'
    });

    // Create linked CustomerProfile if customer
    let profile = null;
    if (assignedRole === 'customer') {
      profile = await CustomerProfile.create({
        user: user._id,
        personalInfo: {
          dob: dob ? new Date(dob) : undefined,
          gender: gender || 'male',
          address: address || '',
          city: city || '',
          state: state || '',
          pincode: pincode || ''
        },
        employmentInfo: {
          employmentType: employmentType || 'salaried',
          companyName: companyName || '',
          monthlyIncome: Number(monthlyIncome) || 0
        },
        financialInfo: {
          monthlyIncome: Number(monthlyIncome) || 0
        },
        panNumber: panNumber ? panNumber.toUpperCase() : '',
        aadhaarNumber: aadhaarNumber || '',
        kycStatus: (panNumber && address) ? 'pending' : 'incomplete'
      });
    }

    const token = generateToken(user._id);

    await logAudit({
      user: user._id,
      userName: user.name,
      role: user.role,
      action: 'USER_REGISTER',
      entity: 'User',
      entityId: user._id,
      description: `New user registration for ${user.email} (${user.role})`,
      req
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status
      },
      profile
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Login user & get token
// @route   POST /api/auth/login
// @access  Public
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    if (user.status !== 'active') {
      return res.status(403).json({ success: false, message: 'Your account is suspended. Please contact administrator.' });
    }

    user.lastLogin = new Date();
    await user.save();

    const token = generateToken(user._id);

    // Fetch profile if customer
    let profile = null;
    if (user.role === 'customer') {
      profile = await CustomerProfile.findOne({ user: user._id });
    }

    await logAudit({
      user: user._id,
      userName: user.name,
      role: user.role,
      action: 'USER_LOGIN',
      entity: 'User',
      entityId: user._id,
      description: `User logged in: ${user.email}`,
      req
    });

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        department: user.department,
        lastLogin: user.lastLogin
      },
      profile
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    let profile = null;
    if (user.role === 'customer') {
      profile = await CustomerProfile.findOne({ user: user._id });
    }

    res.json({
      success: true,
      user,
      profile
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update current user profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = async (req, res) => {
  try {
    const { name, phone, avatar, password } = req.body;
    if (password !== undefined && (typeof password !== 'string' || password.length < 6)) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (avatar) user.avatar = avatar;
    if (password) user.password = password;

    await user.save();

    await logAudit({
      user: user._id,
      userName: user.name,
      role: user.role,
      action: 'PROFILE_UPDATED',
      entity: 'User',
      entityId: user._id,
      description: 'User updated personal profile',
      req
    });

    res.json({
      success: true,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
        avatar: user.avatar
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Forgot password simulation
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || typeof email !== 'string') {
      return res.status(400).json({ success: false, message: 'Please provide an email address' });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    const response = {
      success: true,
      message: 'If an account with that email exists, a password reset token has been generated.'
    };

    if (user && user.status === 'active') {
      const resetToken = crypto.randomBytes(24).toString('hex');
      user.resetPasswordToken = hashResetToken(resetToken);
      user.resetPasswordExpire = Date.now() + 30 * 60 * 1000; // 30 minutes
      await user.save();

      if (process.env.NODE_ENV !== 'production') {
        response.demoResetToken = resetToken;
      }
    }

    res.json(response);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reset password with token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || typeof resetToken !== 'string') {
      return res.status(400).json({ success: false, message: 'Valid resetToken is required' });
    }

    if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters long' });
    }

    const user = await User.findOne({
      resetPasswordToken: hashResetToken(resetToken.trim()),
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired password reset token' });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.json({
      success: true,
      message: 'Password has been successfully updated. You may now login.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  forgotPassword,
  resetPassword,
  hashResetToken
};
