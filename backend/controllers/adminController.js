const User = require("../models/User");
const DoctorProfile = require("../models/DoctorProfile");
const MedicalRecord = require("../models/MedicalRecord");
const AuditLog = require("../models/AuditLog");
const { sendNotification } = require("../utils/notificationHelper");
const { logActivity } = require("../utils/auditHelper");

/**
 * @desc Get all doctors with profile details
 * @route GET /api/admin/doctors
 */
const getAllDoctors = async (req, res) => {
  try {
    const doctors = await DoctorProfile.find().populate("user", "-password");
    res.json(doctors);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Update doctor profile status (Approved / Rejected / Suspended)
 * @route PUT /api/admin/doctors/:id/status
 */
const verifyDoctor = async (req, res) => {
  const { status } = req.body;
  const ipAddress = req.ip || req.connection.remoteAddress;

  if (!["Approved", "Rejected", "Suspended", "Pending"].includes(status)) {
    return res.status(400).json({ message: "Invalid status value" });
  }

  try {
    const doctorProfile = await DoctorProfile.findById(req.params.id).populate("user");
    if (!doctorProfile) {
      return res.status(404).json({ message: "Doctor profile not found" });
    }

    doctorProfile.status = status;
    await doctorProfile.save();

    // Log admin action
    await logActivity(
      req.user._id,
      req.user.email,
      "GRANT_ACCESS", // Mapping admin action to audit categories
      ipAddress,
      true,
      `Changed doctor ${doctorProfile.user.email} status to ${status}`
    );

    // Notify the doctor
    await sendNotification(
      doctorProfile.user._id,
      `Your doctor verification status has been updated to: ${status}`,
      status === "Approved" ? "ACCESS_GRANTED" : "WARNING"
    );

    res.json({ message: `Doctor status updated to ${status}`, doctorProfile });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Get all patients
 * @route GET /api/admin/patients
 */
const getAllPatients = async (req, res) => {
  try {
    const patients = await User.find({ role: "patient" }).select("-password");
    res.json(patients);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Get system analytics for Admin Dashboard
 * @route GET /api/admin/analytics
 */
const getAnalytics = async (req, res) => {
  try {
    const totalPatients = await User.countDocuments({ role: "patient" });
    const totalDoctors = await User.countDocuments({ role: "doctor" });
    const pendingApprovals = await DoctorProfile.countDocuments({ status: "Pending" });
    const totalRecords = await MedicalRecord.countDocuments();
    
    // Sum of file storage used
    const storageResult = await MedicalRecord.aggregate([
      { $group: { _id: null, totalSize: { $sum: "$fileSize" } } }
    ]);
    const totalStorageUsed = storageResult.length > 0 ? storageResult[0].totalSize : 0;

    // Active users today (logged actions in past 24 hours)
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const activeUsersResult = await AuditLog.distinct("user", {
      timestamp: { $gte: twentyFourHoursAgo },
      user: { $ne: null }
    });
    const activeUsersToday = activeUsersResult.length;

    res.json({
      totalPatients,
      totalDoctors,
      pendingApprovals,
      totalRecords,
      totalStorageUsed,
      activeUsersToday
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getAllDoctors, verifyDoctor, getAllPatients, getAnalytics };
