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
}) => {
  try {
    let ipAddress = '127.0.0.1';
    let userAgent = '';

    if (req) {
      ipAddress = req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '127.0.0.1';
      userAgent = req.headers['user-agent'] || '';
      if (!user && req.user) {
        user = req.user._id;
        userName = req.user.name;
        role = req.user.role;
      }
    }

    const log = new AuditLog({
      user,
      userName,
      role,
      action,
      entity,
      entityId: String(entityId),
      ipAddress,
      userAgent,
      description,
      metadata,
      timestamp: new Date()
    });

    await log.save();
    return log;
  } catch (err) {
    console.error('[AuditLog] Failed to record audit log:', err.message);
  }
};

module.exports = { logAudit };
