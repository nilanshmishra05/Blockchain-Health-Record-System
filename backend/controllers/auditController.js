const AuditLog = require("../models/AuditLog");

/**
 * @desc Get all audit logs (Admin only)
 * @route GET /api/audit
 */
const getAuditLogs = async (req, res) => {
  try {
    const logs = await AuditLog.find()
      .populate("user", "name email role")
      .sort({ timestamp: -1 })
      .limit(100); // Caps it to the latest 100 entries for page performance
    res.json(logs);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAuditLogs };
