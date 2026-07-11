const jwt = require("jsonwebtoken");
const User = require("../models/User");
const DoctorProfile = require("../models/DoctorProfile");
const { logActivity } = require("../utils/auditHelper");
const { sendNotification } = require("../utils/notificationHelper");

// Helper to sign JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || "default_jwt_secret_key_12345", {
    expiresIn: "30d",
  });
};

/**
 * @desc Register a new user (Patient, Doctor, or Admin)
 * @route POST /api/auth/register
 */
const registerUser = async (req, res) => {
  const {
    name,
    email,
    password,
    role,
    walletAddress,
    phone,
    nationalId,
    specialization,
    licenseNumber,
    clinicAddress,
  } = req.body;

  const ipAddress = req.ip || req.connection.remoteAddress;

  try {
    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      await logActivity(null, email, "LOGIN", ipAddress, false, "Registration failed: Email already registered");
      return res.status(400).json({ message: "User already exists with this email" });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role,
      walletAddress,
      phone,
      nationalId, // Labeled clearly as mock demo Government ID
    });

    if (user) {
      let doctorProfile = null;

      // If user is a doctor, create the DoctorProfile
      if (role === "doctor") {
        if (!specialization || !licenseNumber) {
          // Rollback user creation
          await User.findByIdAndDelete(user._id);
          return res.status(400).json({ message: "Doctors must provide specialization and license number" });
        }

        doctorProfile = await DoctorProfile.create({
          user: user._id,
          specialization,
          licenseNumber,
          clinicAddress: clinicAddress || "",
          status: "Pending", // Starts as Pending, requires Admin approval
        });
      }

      // Log success and notify
      await logActivity(user._id, user.email, "LOGIN", ipAddress, true, `User registered successfully as ${role}`);
      await sendNotification(user._id, `Welcome to BHRS, ${user.name}! Your account has been created.`, "LOGIN");

      if (role === "doctor") {
        await sendNotification(user._id, "Your profile is pending admin approval. You can view records once approved.", "WARNING");
      }

      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        walletAddress: user.walletAddress,
        phone: user.phone,
        nationalId: user.nationalId,
        doctorProfile: doctorProfile,
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Invalid user data" });
    }
  } catch (error) {
    console.error("Register Error:", error);
    await logActivity(null, email, "LOGIN", ipAddress, false, `Registration error: ${error.message}`);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Authenticate user & get token
 * @route POST /api/auth/login
 */
const loginUser = async (req, res) => {
  const { email, password } = req.body;
  const ipAddress = req.ip || req.connection.remoteAddress;

  try {
    const user = await User.findOne({ email });

    if (user && (await user.matchPassword(password))) {
      let doctorProfile = null;

      if (user.role === "doctor") {
        doctorProfile = await DoctorProfile.findOne({ user: user._id });
      }

      // Log activity and notify
      await logActivity(user._id, user.email, "LOGIN", ipAddress, true, "User logged in successfully");
      await sendNotification(user._id, `Login detected from IP ${ipAddress === "::1" || ipAddress === "127.0.0.1" ? "Localhost" : "Remote"}`, "LOGIN");

      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        walletAddress: user.walletAddress,
        phone: user.phone,
        nationalId: user.nationalId,
        doctorProfile: doctorProfile,
        token: generateToken(user._id),
      });
    } else {
      await logActivity(null, email, "LOGIN", ipAddress, false, "Login failed: Invalid credentials");
      res.status(401).json({ message: "Invalid email or password" });
    }
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Get user profile
 * @route GET /api/auth/me
 */
const getCurrentUser = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (user) {
      let doctorProfile = null;
      if (user.role === "doctor") {
        doctorProfile = await DoctorProfile.findOne({ user: user._id });
      }
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        walletAddress: user.walletAddress,
        phone: user.phone,
        nationalId: user.nationalId,
        doctorProfile: doctorProfile,
      });
    } else {
      res.status(404).json({ message: "User not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { registerUser, loginUser, getCurrentUser };
