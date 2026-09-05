const AuditLog = require('../models/AuditLog');
const SystemSetting = require('../models/SystemSetting');
const { logAudit } = require('../services/auditService');

// @desc    Get audit logs
// @route   GET /api/audit
// @access  Private (Admin)
const getAuditLogs = async (req, res) => {
  try {
    const { action, entity, search, page = 1, limit = 20 } = req.query;

    const query = {};
    if (action && action !== 'all') query.action = action;
    if (entity && entity !== 'all') query.entity = entity;
    if (search) {
      query.$or = [
        { userName: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { entityId: { $regex: search, $options: 'i' } }
      ];
    }

    const total = await AuditLog.countDocuments(query);
    const logs = await AuditLog.find(query)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(Number(limit));

    res.json({
      success: true,
      logs,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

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
    let settings = await SystemSetting.findOne();
    if (!settings) {
      settings = new SystemSetting({});
    }

    Object.assign(settings, req.body);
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
  getAuditLogs,
  getSettings,
  updateSettings
};
