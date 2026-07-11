const express = require("express");
const multer = require("multer");
const { uploadRecord, getPatientRecords, downloadRecordFile } = require("../controllers/recordController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Multer setup using MemoryStorage
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // Limit files to 10MB
  },
});

router.post("/upload", protect, upload.single("file"), uploadRecord);
router.get("/patient/:patientId", protect, getPatientRecords);
router.get("/download/:recordId", protect, downloadRecordFile);

module.exports = router;
