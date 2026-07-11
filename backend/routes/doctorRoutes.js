const express = require("express");
const { searchPatients, updateProfile } = require("../controllers/doctorController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorize("doctor"));

router.get("/search-patients", searchPatients);
router.put("/profile", updateProfile);

module.exports = router;
