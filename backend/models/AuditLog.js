const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  userEmail: {
    type: String,
    default: "",
  },
  action: {
    type: String,
    required: true,
    enum: ["LOGIN", "UPLOAD", "GRANT_ACCESS", "REVOKE_ACCESS", "DOWNLOAD_FILE"],
  },
  ipAddress: {
    type: String,
    default: "127.0.0.1",
  },
  success: {
    type: Boolean,
    default: true,
  },
  details: {
    type: String,
    default: "",
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("AuditLog", auditLogSchema);
