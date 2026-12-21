const AuditLog = require('../models/AuditLog');

const logAudit = async ({
  user = null,
  userName = 'System',
  role = 'system',
  action,
  entity,
  entityId = '',
  description,
  metadata = {},
  req = null
} = {}) => {
  try {
    let ipAddress = '127.0.0.1';
    let userAgent = '';

    if (req && typeof req === 'object') {
      const headers = req.headers || {};
      const forwarded = headers['x-forwarded-for'];
      ipAddress = (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) || req.socket?.remoteAddress || '127.0.0.1';
      userAgent = typeof headers['user-agent'] === 'string' ? headers['user-agent'] : '';
      if (!user && req.user) {
        user = req.user._id;
        userName = req.user.name || userName;
        role = req.user.role || role;
      }
    }

    const log = new AuditLog({
      user,
      userName,
      role,
      action,
      entity,
      entityId: entityId !== null && entityId !== undefined ? String(entityId) : '',
      ipAddress,
      userAgent,
      description,
      metadata: metadata && typeof metadata === 'object' ? metadata : {},
      timestamp: new Date()
    });

    await log.save();
    return log;
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
    return null;
  }
};

module.exports = { logAudit };
