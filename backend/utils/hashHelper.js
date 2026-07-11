const crypto = require("crypto");

/**
 * Compute SHA-256 hash of a buffer.
 * @param {Buffer} buffer 
 * @returns {string} hex digest
 */
const computeSHA256 = (buffer) => {
  return crypto.createHash("sha256").update(buffer).digest("hex");
};

module.exports = { computeSHA256 };
