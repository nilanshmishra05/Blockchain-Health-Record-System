const mongoose = require("mongoose");
const User = require("../models/User");

const connectDB = async () => {
  try {
    const connUri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/blockchain_health_records";
    const conn = await mongoose.connect(connUri);
    console.log(`MongoDB Connected: ${conn.connection.host}`);

    // Auto-seed default administrator profile if database is fresh
    const adminExists = await User.findOne({ role: "admin" });
    if (!adminExists) {
      await User.create({
        name: "System Administrator",
        email: "admin@healthledger.com",
        password: "adminpassword123",
        role: "admin",
        walletAddress: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", // Hardhat Account #0
        phone: "+1 (555) 019-9999",
        nationalId: "DEMO-ADMIN-001"
      });
      console.log("==================================================================");
      console.log("Fresh Database Detected: Seeding Default System Admin");
      console.log("Email: admin@healthledger.com");
      console.log("Password: adminpassword123");
      console.log("==================================================================");
    }
  } catch (error) {
    console.error(`MongoDB connection error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
