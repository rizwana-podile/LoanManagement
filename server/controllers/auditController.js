const AuditLog = require('../models/AuditLog');
const SystemSetting = require('../models/SystemSetting');
const { logAudit } = require('../services/auditService');

const escapeRegex = (v) => String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getAuditLogs = async (req, res) => {
  try {
    const { action, entity, search } = req.query || {};
    const parsedPage = Number(req.query?.page);
    const parsedLimit = Number(req.query?.limit);
    const page = Number.isInteger(parsedPage) && parsedPage >= 1 ? parsedPage : 1;
    const limit = Number.isInteger(parsedLimit) && parsedLimit >= 1 ? Math.min(parsedLimit, 100) : 20;

    const query = {};
    if (action && action !== 'all') query.action = String(action);
    if (entity && entity !== 'all') query.entity = String(entity);
    if (typeof search === 'string' && search.trim()) {
      const safe = escapeRegex(search.trim());
      query.$or = [
        { userName: { $regex: safe, $options: 'i' } },
        { description: { $regex: safe, $options: 'i' } },
        { entityId: { $regex: safe, $options: 'i' } }
      ];
    }

    const total = await AuditLog.countDocuments(query);
    const logs = await AuditLog.find(query)
      .sort({ timestamp: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    res.json({ success: true, logs, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getSettings = async (req, res) => {
  try {
    let settings = await SystemSetting.findOne();
    if (!settings) settings = await SystemSetting.create({});
    res.json({ success: true, settings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const updateSettings = async (req, res) => {
  try {
    const allowed = ['organizationName', 'supportEmail', 'supportPhone', 'currency', 'defaultInterestRate', 'defaultPenaltyRate', 'gracePeriodDays', 'maxLoanAmount', 'minCreditScore', 'autoApproveEnabled'];
    const payload = {};
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body || {}, key) && req.body[key] !== undefined) {
        payload[key] = req.body[key];
      }
    }
    if (Object.keys(payload).length === 0) {
      return res.status(400).json({ success: false, message: 'No valid settings fields provided' });
    }
    if (payload.defaultInterestRate !== undefined && (!Number.isFinite(Number(payload.defaultInterestRate)) || Number(payload.defaultInterestRate) < 0 || Number(payload.defaultInterestRate) > 100)) {
      return res.status(400).json({ success: false, message: 'defaultInterestRate must be between 0 and 100' });
    }
    if (payload.defaultPenaltyRate !== undefined && (!Number.isFinite(Number(payload.defaultPenaltyRate)) || Number(payload.defaultPenaltyRate) < 0 || Number(payload.defaultPenaltyRate) > 100)) {
      return res.status(400).json({ success: false, message: 'defaultPenaltyRate must be between 0 and 100' });
    }

    let settings = await SystemSetting.findOne();
    if (!settings) settings = new SystemSetting({});
    Object.assign(settings, payload);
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

module.exports = { getAuditLogs, getSettings, updateSettings };
