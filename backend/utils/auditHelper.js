const AuditLog = require("../models/AuditLog");

/**
 * Creates an audit log entry in the database.
 * @param {string|null} userId 
 * @param {string} userEmail 
 * @param {string} action 
 * @param {string} ipAddress 
 * @param {boolean} success 
 * @param {string} details 
 */
const logActivity = async (userId, userEmail, action, ipAddress, success, details = "") => {
  try {
    // Mask IP address for sensitivity during production (e.g., anonymize last octet)
    let maskedIp = ipAddress || "127.0.0.1";
    if (maskedIp !== "localhost" && maskedIp !== "127.0.0.1" && maskedIp !== "::1") {
      const parts = maskedIp.split(".");
      if (parts.length === 4) {
        maskedIp = `${parts[0]}.${parts[1]}.${parts[2]}.xxx`;
      }
    }
    
    await AuditLog.create({
      user: userId,
      userEmail: userEmail,
      action: action,
      ipAddress: maskedIp,
      success: success,
      details: details,
    });
  } catch (error) {
    console.error("Failed to write audit log:", error.message);
  }
};

module.exports = { logActivity };
