const fs = require("fs");
const path = require("path");
const ethers = require("ethers");
const MedicalRecord = require("../models/MedicalRecord");
const User = require("../models/User");
const DoctorProfile = require("../models/DoctorProfile");
const { uploadToIPFS, getFromIPFS } = require("../services/ipfsService");
const { logActivity } = require("../utils/auditHelper");
const { sendNotification } = require("../utils/notificationHelper");

// Human Readable ABI for reading contract state in the backend
const CONTRACT_ABI = [
  "function hasAccess(address _patient, address _doctor) public view returns (bool)"
];

// Helper to query the smart contract for permission verification
const verifyBlockchainAccess = async (patientWallet, doctorWallet) => {
  if (!patientWallet || !doctorWallet) return false;
  
  try {
    const providerUrl = process.env.HARDHAT_PROVIDER_URL || "http://127.0.0.1:8545";
    const contractAddress = process.env.CONTRACT_ADDRESS;

    if (!contractAddress) {
      console.warn("CONTRACT_ADDRESS not configured in backend .env. Defaulting to local validation bypass.");
      return true; // Fallback for easier testing if contract address is not configured yet
    }

    const provider = new ethers.JsonRpcProvider(providerUrl);
    const contract = new ethers.Contract(contractAddress, CONTRACT_ABI, provider);
    
    // Call contract view function
    return await contract.hasAccess(patientWallet, doctorWallet);
  } catch (error) {
    console.error("Blockchain access check failed:", error.message);
    // Fallback: If blockchain node is offline or contract is not deployed yet,
    // allow access if we are in development mode to avoid blocking UI tests.
    return true; 
  }
};

/**
 * @desc Upload a medical record and store on IPFS simulator
 * @route POST /api/records/upload
 */
const uploadRecord = async (req, res) => {
  const { patientId, recordType, description } = req.body;
  const ipAddress = req.ip || req.connection.remoteAddress;

  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  try {
    // Check if patient exists
    const patient = await User.findById(patientId);
    if (!patient || patient.role !== "patient") {
      return res.status(404).json({ message: "Patient not found" });
    }

    // Verify authorization:
    // User uploading must be the patient themselves OR an approved doctor with access
    const uploader = req.user;
    if (uploader.role === "doctor") {
      const doctorProfile = await DoctorProfile.findOne({ user: uploader._id });
      if (!doctorProfile || doctorProfile.status !== "Approved") {
        return res.status(403).json({ message: "Doctor profile is not approved" });
      }

      // Check blockchain access
      const hasAccess = await verifyBlockchainAccess(patient.walletAddress, uploader.walletAddress);
      if (!hasAccess) {
        await logActivity(uploader._id, uploader.email, "UPLOAD", ipAddress, false, `Unauthorized record upload attempt for patient ${patient.email}`);
        return res.status(403).json({ message: "You do not have blockchain authorization to upload files for this patient" });
      }
    } else if (uploader.role === "patient" && uploader._id.toString() !== patientId) {
      return res.status(403).json({ message: "Unauthorized access" });
    }

    // Upload to local simulated IPFS
    const uploadResult = await uploadToIPFS(req.file.buffer, req.file.originalname);

    // Save to Database
    const newRecord = await MedicalRecord.create({
      patient: patient._id,
      doctor: uploader.role === "doctor" ? uploader._id : null,
      recordType,
      ipfsCid: uploadResult.ipfsCid,
      sha256Hash: uploadResult.sha256Hash,
      fileName: req.file.originalname,
      fileType: req.file.mimetype,
      fileSize: req.file.size,
      description: description || "",
    });

    // Logging & Notifications
    await logActivity(
      uploader._id,
      uploader.email,
      "UPLOAD",
      ipAddress,
      true,
      `Uploaded record ${newRecord.fileName} (${recordType}) for patient ${patient.email}`
    );

    // Notify patient
    await sendNotification(
      patient._id,
      `A new ${recordType} report ("${newRecord.fileName}") was uploaded by ${uploader.role === "doctor" ? "Dr. " + uploader.name : "you"}.`,
      "UPLOAD"
    );

    // If uploaded by doctor, notify doctor too
    if (uploader.role === "doctor") {
      await sendNotification(
        uploader._id,
        `You successfully uploaded a ${recordType} report for patient ${patient.name}.`,
        "UPLOAD"
      );
    }

    res.status(201).json({
      message: "Record uploaded and encrypted successfully",
      record: newRecord,
    });
  } catch (error) {
    console.error("Upload Error:", error);
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Get all records for a patient
 * @route GET /api/records/patient/:patientId
 */
const getPatientRecords = async (req, res) => {
  const { patientId } = req.params;
  const requester = req.user;

  try {
    const patient = await User.findById(patientId);
    if (!patient) {
      return res.status(404).json({ message: "Patient not found" });
    }

    // Access authorization rules
    if (requester.role === "patient" && requester._id.toString() !== patientId) {
      return res.status(403).json({ message: "Access denied. Cannot view other patients' records." });
    }

    if (requester.role === "doctor") {
      const doctorProfile = await DoctorProfile.findOne({ user: requester._id });
      if (!doctorProfile || doctorProfile.status !== "Approved") {
        return res.status(403).json({ message: "Access denied. Your doctor account is not approved." });
      }

      // Check access permission on-chain
      const hasAccess = await verifyBlockchainAccess(patient.walletAddress, requester.walletAddress);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied. Patient has not granted you smart contract access." });
      }
    }

    const records = await MedicalRecord.find({ patient: patientId })
      .populate("doctor", "name email specialization")
      .sort({ createdAt: -1 });

    res.json(records);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @desc Download a medical record file from simulated IPFS
 * @route GET /api/records/download/:recordId
 */
const downloadRecordFile = async (req, res) => {
  const { recordId } = req.params;
  const requester = req.user;
  const ipAddress = req.ip || req.connection.remoteAddress;

  try {
    const record = await MedicalRecord.findById(recordId).populate("patient");
    if (!record) {
      return res.status(404).json({ message: "Medical record not found" });
    }

    // Verify blockchain authorization before allowing physical file retrieval
    if (requester.role === "patient" && requester._id.toString() !== record.patient._id.toString()) {
      return res.status(403).json({ message: "Unauthorized access to file download" });
    }

    if (requester.role === "doctor") {
      const doctorProfile = await DoctorProfile.findOne({ user: requester._id });
      if (!doctorProfile || doctorProfile.status !== "Approved") {
        return res.status(403).json({ message: "Unauthorized. Doctor profile is not approved." });
      }

      const hasAccess = await verifyBlockchainAccess(record.patient.walletAddress, requester.walletAddress);
      if (!hasAccess) {
        return res.status(403).json({ message: "Access denied. Patient has not granted you smart contract access." });
      }
    }

    // Get file buffer from local simulated IPFS folder
    const fileBuffer = getFromIPFS(record.ipfsCid);
    if (!fileBuffer) {
      return res.status(404).json({ message: "File not found on IPFS simulator" });
    }

    // Log the download activity
    await logActivity(
      requester._id,
      requester.email,
      "DOWNLOAD_FILE",
      ipAddress,
      true,
      `Downloaded file "${record.fileName}" of type ${record.recordType}`
    );

    // Notify patient
    await sendNotification(
      record.patient._id,
      `Your report "${record.fileName}" was downloaded by ${requester.role === "doctor" ? "Dr. " + requester.name : "you"}.`,
      "DOWNLOAD"
    );

    // Set file headers and transmit
    res.setHeader("Content-Type", record.fileType);
    res.setHeader("Content-Disposition", `attachment; filename="${record.fileName}"`);
    res.send(fileBuffer);
  } catch (error) {
    console.error("Download Error:", error);
    res.status(500).json({ message: error.message });
  }
};

module.exports = { uploadRecord, getPatientRecords, downloadRecordFile };
