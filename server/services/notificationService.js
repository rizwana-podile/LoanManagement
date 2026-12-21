const Notification = require('../models/Notification');
const User = require('../models/User');

const createNotification = async ({ recipient, sender = null, type, title, message, link = '' } = {}) => {
  try {
    if (!recipient) return null;
    if (typeof title !== 'string' || !title.trim() || typeof message !== 'string' || !message.trim()) {
      return null;
    }
    const notification = new Notification({
      recipient,
      sender,
      type,
      title: title.trim(),
      message: message.trim(),
      link: typeof link === 'string' ? link : ''
    });
    await notification.save();
    return notification;
  } catch (err) {
    console.error('[NotificationService] Error creating notification:', err.message);
    return null;
  }
};

const notifyRoles = async (roles, { sender = null, type, title, message, link = '' } = {}) => {
  try {
    const roleList = (Array.isArray(roles) ? roles : [roles]).filter(r => typeof r === 'string' && r.trim());
    if (roleList.length === 0) return 0;
    const users = await User.find({ role: { $in: roleList }, status: 'active' }).select('_id');
    const promises = users.map(user =>
      Notification.create({
        recipient: user._id,
        sender,
        type,
        title,
        message,
        link: typeof link === 'string' ? link : ''
      })
    );
    await Promise.all(promises);
    return users.length;
  } catch (err) {
    console.error('[NotificationService] Error notifying roles:', err.message);
    return 0;
  }
};

module.exports = { createNotification, notifyRoles };
