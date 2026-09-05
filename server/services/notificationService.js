const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * Send notification to a specific user
 */
const createNotification = async ({ recipient, sender = null, type, title, message, link = '' }) => {
  try {
    if (!recipient) return null;
    const notification = new Notification({
      recipient,
      sender,
      type,
      title,
      message,
      link
    });
    await notification.save();
    return notification;
  } catch (err) {
    console.error('[NotificationService] Error creating notification:', err.message);
  }
};

/**
 * Broadcast notification to all users of specific roles (e.g. ['admin'], ['admin', 'officer'])
 */
const notifyRoles = async (roles, { sender = null, type, title, message, link = '' }) => {
  try {
    const users = await User.find({ role: { $in: Array.isArray(roles) ? roles : [roles] }, status: 'active' }).select('_id');
    const promises = users.map(user =>
      Notification.create({
        recipient: user._id,
        sender,
        type,
        title,
        message,
        link
      })
    );
    await Promise.all(promises);
  } catch (err) {
    console.error('[NotificationService] Error notifying roles:', err.message);
  }
};

module.exports = {
  createNotification,
  notifyRoles
};
