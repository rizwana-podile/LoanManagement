const SystemSetting = require('../models/SystemSetting');
const { logAudit } = require('../services/auditService');
const { validateSettingsPayload } = require('../utils/catalogValidation');

// @desc    Get system settings
// @route   GET /api/settings
// @access  Public / Protected
const getSettings = async (req, res) => {
  try {
    let settings = await SystemSetting.findOne();
    if (!settings) {
      settings = await SystemSetting.create({});
    }
    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update system settings
// @route   PUT /api/settings
// @access  Private (Admin)
const updateSettings = async (req, res) => {
  try {
    const { updates, error: validationError } = validateSettingsPayload(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    let settings = await SystemSetting.findOne();
    if (!settings) {
      settings = new SystemSetting({});
    }

    Object.assign(settings, updates);
    await settings.save();

    await logAudit({
      user: req.user._id,
      userName: req.user.name,
      role: req.user.role,
      action: 'SYSTEM_SETTINGS_UPDATED',
      entity: 'SystemSetting',
      entityId: settings._id,
      description: 'Admin updated organization settings',
      req
    });

    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getSettings,
  updateSettings
};
