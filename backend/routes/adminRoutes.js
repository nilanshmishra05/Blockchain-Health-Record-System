const express = require("express");
const { getAllDoctors, verifyDoctor, getAllPatients, getAnalytics } = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// All admin routes are protected and restricted to the 'admin' role
router.use(protect, authorize("admin"));

router.get("/doctors", getAllDoctors);
router.put("/doctors/:id/status", verifyDoctor);
router.get("/patients", getAllPatients);
router.get("/analytics", getAnalytics);

module.exports = router;
