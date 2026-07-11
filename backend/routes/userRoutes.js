const express = require("express");
const User = require("../models/User");
const DoctorProfile = require("../models/DoctorProfile");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

/**
 * @desc Get all approved doctors
 * @route GET /api/users/doctors/approved
 */
router.get("/doctors/approved", protect, async (req, res) => {
  try {
    const doctors = await DoctorProfile.find({ status: "Approved" }).populate("user", "-password");
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

/**
 * @desc Get user profile by ID (e.g., for QR scanning by doctor)
 * @route GET /api/users/:id
 */
router.get("/:id", protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Role-based restriction:
    // Patients can only look up themselves
    // Doctors can look up patients (basic info is public to doctors; records are protected)
    // Admins can look up anyone
    if (req.user.role === "patient" && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({ message: "Access denied. Cannot view other users' profiles." });
    }

    if (req.user.role === "doctor") {
      const doctorProfile = await DoctorProfile.findOne({ user: req.user._id });
      if (!doctorProfile || doctorProfile.status !== "Approved") {
        return res.status(403).json({ message: "Access denied. Doctor account not approved." });
      }
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
