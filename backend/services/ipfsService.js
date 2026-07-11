const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { computeSHA256 } = require("../utils/hashHelper");

// Helper to generate a realistic Base58-like Qm CID for demo purposes
const generateMockCid = (buffer) => {
  const hash = crypto.createHash("sha256").update(buffer).digest("hex");
  // Character mapping for mock base58
  const chars = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  let mockCid = "Qm";
  // Convert hex chunks to mock base58 characters
  for (let i = 0; i < 44; i++) {
    const code = hash.charCodeAt(i % hash.length) + i;
    mockCid += chars[code % chars.length];
  }
  return mockCid;
};

const uploadToIPFS = async (fileBuffer, fileName) => {
  const sha256Hash = computeSHA256(fileBuffer);
  
  // Check if Pinata keys are configured
  if (process.env.PINATA_API_KEY && process.env.PINATA_API_SECRET) {
    try {
      // Pinata API integration (if configured by the user)
      const axios = require("axios");
      const FormData = require("form-data");
      
      const formData = new FormData();
      formData.append("file", fileBuffer, { filename: fileName });
      
      const response = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", formData, {
        headers: {
          ...formData.getHeaders(),
          pinata_api_key: process.env.PINATA_API_KEY,
          pinata_secret_api_key: process.env.PINATA_API_SECRET,
        },
      });
      
      return {
        ipfsCid: response.data.IpfsHash,
        sha256Hash: sha256Hash,
        isMock: false,
      };
    } catch (error) {
      console.warn("Failed to upload to Pinata, falling back to local mock IPFS:", error.message);
    }
  }

  // Local IPFS Simulation (Default & highly robust for offline testing)
  const cid = generateMockCid(fileBuffer);
  
  const uploadDir = path.join(__dirname, "../uploads/mock-ipfs");
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }

  const filePath = path.join(uploadDir, cid);
  fs.writeFileSync(filePath, fileBuffer);

  return {
    ipfsCid: cid,
    sha256Hash: sha256Hash,
    isMock: true,
  };
};

const getFromIPFS = (cid) => {
  const uploadDir = path.join(__dirname, "../uploads/mock-ipfs");
  const filePath = path.join(uploadDir, cid);
  
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath);
  }
  return null;
};

module.exports = { uploadToIPFS, getFromIPFS };
