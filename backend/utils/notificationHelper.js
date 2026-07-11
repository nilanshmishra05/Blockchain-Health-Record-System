const Notification = require("../models/Notification");

/**
 * Creates a user notification entry in the database.
 * @param {string} userId 
 * @param {string} message 
 * @param {string} type - 'UPLOAD' | 'ACCESS_GRANTED' | 'ACCESS_REVOKED' | 'DOWNLOAD' | 'LOGIN' | 'WARNING'
 */
const sendNotification = async (userId, message, type) => {
  try {
    await Notification.create({
      user: userId,
      message: message,
      type: type,
    });
  } catch (error) {
    console.error("Failed to create notification:", error.message);
  }
};

module.exports = { sendNotification };
