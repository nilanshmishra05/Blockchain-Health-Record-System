const User = require("../models/User");
const DoctorProfile = require("../models/DoctorProfile");
const mongoose = require("mongoose");

/**
 * @desc Search patients using multiple filters
 * @route GET /api/doctors/search-patients
 */
const searchPatients = async (req, res) => {
  const { q, filter } = req.query;

  if (!q) {
    return res.status(400).json({ message: "Search query is required" });
  }

  try {
    let searchCriteria = {};
    
    // Add default filter query
    const regexQuery = { $regex: q, $options: "i" };

    if (filter === "name") {
      searchCriteria = { role: "patient", name: regexQuery };
    } else if (filter === "email") {
      searchCriteria = { role: "patient", email: regexQuery };
    } else if (filter === "phone") {
      searchCriteria = { role: "patient", phone: regexQuery };
    } else if (filter === "wallet") {
      searchCriteria = { role: "patient", walletAddress: regexQuery };
    } else if (filter === "id") {
      if (mongoose.Types.ObjectId.isValid(q)) {
        searchCriteria = { role: "patient", _id: q };
      } else {
        return res.status(400).json({ message: "Invalid Patient ID format" });
      }
    } else {
      // Default: Search across all text fields
      const orConditions = [
        { name: regexQuery },
        { email: regexQuery },
        { phone: regexQuery },
        { walletAddress: regexQuery }
      ];
      if (mongoose.Types.ObjectId.isValid(q)) {
        orConditions.push({ _id: q });
      }
      searchCriteria = {
        role: "patient",
        $or: orConditions
      };
    }

    const patients = await User.find(searchCriteria).select("-password");
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Get or update current doctor's profile
 * @route PUT /api/doctors/profile
 */
const updateProfile = async (req, res) => {
  const { specialization, clinicAddress, name, phone, walletAddress } = req.body;

  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Update user base fields
    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (walletAddress) user.walletAddress = walletAddress;
    await user.save();

    // Update profile fields
    const profile = await DoctorProfile.findOne({ user: user._id });
    if (profile) {
      if (specialization) profile.specialization = specialization;
      if (clinicAddress) profile.clinicAddress = clinicAddress;
      await profile.save();
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      walletAddress: user.walletAddress,
      phone: user.phone,
      doctorProfile: profile,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { searchPatients, updateProfile };
