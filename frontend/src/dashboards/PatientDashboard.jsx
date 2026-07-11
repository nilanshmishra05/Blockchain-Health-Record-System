import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { Web3Context } from "../context/Web3Context";
import { api } from "../api/client";
import { calculateSHA256 } from "../utils/verifyHash";
import { generateMedicalHistoryPdf } from "../services/pdfService";
import QrCodeDisplay from "../components/QrCodeDisplay";
import Timeline from "../components/Timeline";
import { 
  FileText, 
  Upload, 
  UserCheck, 
  FolderLock, 
  Download, 
  FileCheck, 
  FileWarning, 
  Database,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  Search,
  CheckCircle,
  XCircle,
  HelpCircle
} from "lucide-react";
import confetti from "canvas-confetti";

const PatientDashboard = () => {
  const { user } = useContext(AuthContext);
  const { 
    account, 
    addRecordOnChain, 
    grantAccessOnChain, 
    revokeAccessOnChain, 
    hasAccessOnChain 
  } = useContext(Web3Context);

  const [records, setRecords] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [accessMap, setAccessMap] = useState({}); // { [doctorWallet]: boolean }
  const [checkingAccess, setCheckingAccess] = useState(false);

  // File Upload states
  const [file, setFile] = useState(null);
  const [recordType, setRecordType] = useState("Diagnosis");
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");

  // Verification States
  const [verificationMap, setVerificationMap] = useState({}); // { [recordId]: 'VERIFIED' | 'FAILED' | 'PENDING' }

  const loadData = async () => {
    try {
      // 1. Fetch patient's medical records
      const recordData = await api.get(`/api/records/patient/${user._id}`);
      setRecords(recordData || []);

      // 2. Fetch approved doctors in the system
      const doctorData = await api.get("/api/users/doctors/approved");
      setDoctors(doctorData || []);
    } catch (err) {
      console.error("Failed to load patient dashboard data:", err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Query blockchain access maps whenever MetaMask account or doctors load
  const checkDoctorAccessPermissions = async () => {
    if (!account || doctors.length === 0) return;
    setCheckingAccess(true);
    try {
      const newAccessMap = {};
      for (let doc of doctors) {
        if (doc.user && doc.user.walletAddress) {
          const hasAccess = await hasAccessOnChain(account, doc.user.walletAddress);
          newAccessMap[doc.user.walletAddress] = hasAccess;
        }
      }
      setAccessMap(newAccessMap);
    } catch (err) {
      console.error("Failed checking blockchain access:", err.message);
    } finally {
      setCheckingAccess(false);
    }
  };

  useEffect(() => {
    checkDoctorAccessPermissions();
  }, [account, doctors]);

  // Grant access transaction handler
  const handleGrantAccess = async (doctorWallet, doctorName) => {
    if (!account) {
      alert("Please connect your MetaMask wallet first.");
      return;
    }
    
    try {
      setUploadStatus(`Pending approval: Authorizing Dr. ${doctorName}...`);
      await grantAccessOnChain(doctorWallet);
      
      // Update local state map
      setAccessMap(prev => ({ ...prev, [doctorWallet]: true }));
      setUploadStatus(`Access successfully granted to Dr. ${doctorName}!`);
      
      // Trigger confetti WOW effect
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 }
      });

      // Clear status after 3s
      setTimeout(() => setUploadStatus(""), 4000);
      loadData();
    } catch (err) {
      console.error(err);
      setUploadStatus("Access authorization cancelled or failed.");
      setTimeout(() => setUploadStatus(""), 4000);
    }
  };

  // Revoke access transaction handler
  const handleRevokeAccess = async (doctorWallet, doctorName) => {
    if (!account) {
      alert("Please connect your MetaMask wallet first.");
      return;
    }
    
    try {
      setUploadStatus(`Pending approval: Revoking access from Dr. ${doctorName}...`);
      await revokeAccessOnChain(doctorWallet);
      
      setAccessMap(prev => ({ ...prev, [doctorWallet]: false }));
      setUploadStatus(`Access successfully revoked from Dr. ${doctorName}.`);
      
      setTimeout(() => setUploadStatus(""), 4000);
      loadData();
    } catch (err) {
      console.error(err);
      setUploadStatus("Access revocation cancelled or failed.");
      setTimeout(() => setUploadStatus(""), 4000);
    }
  };

  // Upload report handler
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      alert("Please select a file to upload");
      return;
    }
    if (!account) {
      alert("Please connect your MetaMask wallet. All medical record uploads must be signed on-chain.");
      return;
    }

    setUploading(true);
    setUploadStatus("Step 1/2: Hashing and uploading record to IPFS...");
    
    try {
      // 1. Upload file buffer to backend Express IPFS simulator
      const formData = new FormData();
      formData.append("file", file);
      formData.append("patientId", user._id);
      formData.append("recordType", recordType);
      formData.append("description", description);

      const response = await api.post("/api/records/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const { ipfsCid, sha256Hash, fileName } = response.record;

      setUploadStatus("Step 2/2: Confirm transaction in MetaMask to seal record on blockchain...");

      // 2. Write metadata to Smart Contract on-chain
      await addRecordOnChain(
        user.walletAddress || account, // patient's wallet address
        ipfsCid,
        sha256Hash,
        fileName,
        recordType
      );

      setUploadStatus("✅ Upload and Blockchain registration successful!");
      
      // Celebrate
      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.7 }
      });

      // Reset form states
      setFile(null);
      setDescription("");
      
      setTimeout(() => setUploadStatus(""), 5000);
      loadData();
    } catch (err) {
      console.error(err);
      setUploadStatus(`Error: ${err.message || "Upload process interrupted."}`);
    } finally {
      setUploading(false);
    }
  };

  // Download and verify file integrity
  const handleDownload = async (recordId, expectedHash, fileName) => {
    setVerificationMap(prev => ({ ...prev, [recordId]: "PENDING" }));
    
    try {
      // 1. Fetch file as Blob from backend
      const blob = await api.get(`/api/records/download/${recordId}`);
      
      // 2. Compute SHA-256 hash of the downloaded blob on the client
      const computedHash = await calculateSHA256(blob);

      // 3. Compare with contract metadata hash
      if (computedHash === expectedHash) {
        setVerificationMap(prev => ({ ...prev, [recordId]: "VERIFIED" }));
        
        // Trigger small success confetti
        confetti({
          particleCount: 40,
          spread: 40,
          colors: ["#00ff87", "#60efa0"]
        });
      } else {
        setVerificationMap(prev => ({ ...prev, [recordId]: "FAILED" }));
      }

      // 4. Download file in browser
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error("Integrity download check failed:", err.message);
      alert(`Integrity download failed: ${err.message}`);
      setVerificationMap(prev => ({ ...prev, [recordId]: "FAILED" }));
    }
  };

  // Metrics helper
  const totalStorage = records.reduce((sum, r) => sum + (r.fileSize || 0), 0);
  const formattedStorage = (totalStorage / 1024).toFixed(1); // KB
  const activePermissions = Object.values(accessMap).filter(val => val === true).length;

  return (
    <div className="main-content">
      {/* Wallet Connect Banner */}
      {!account && (
        <div style={{ background: "rgba(255, 8, 68, 0.08)", border: "1px solid rgba(255, 8, 68, 0.2)", padding: "1rem", borderRadius: "10px", color: "var(--color-danger)", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <FolderLock style={{ width: "24px", height: "24px" }} />
            <span>
              <strong>Wallet Disconnected:</strong> Connect MetaMask to sign consent listings and verify records on-chain.
            </span>
          </div>
        </div>
      )}

      {/* Top Banner Options */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <h2 style={{ fontSize: "1.75rem" }}>Patient Dashboard</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Access control, file integrity logs, and medical report history
          </p>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <QrCodeDisplay patient={user} />
          <button 
            onClick={() => generateMedicalHistoryPdf(user, records)} 
            className="btn btn-primary"
            style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
            disabled={records.length === 0}
          >
            <FileText style={{ width: "18px", height: "18px" }} />
            <span>Generate Medical History PDF</span>
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="glass-panel stat-card">
          <div className="stat-header">
            <span>TOTAL MEDICAL RECORDS</span>
            <FileText style={{ width: "16px", height: "16px", color: "var(--color-primary)" }} />
          </div>
          <span className="stat-value">{records.length}</span>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-header">
            <span>ACTIVE DOCTOR CONSENTS</span>
            <UserCheck style={{ width: "16px", height: "16px", color: "var(--color-secondary)" }} />
          </div>
          <span className="stat-value">{checkingAccess ? "..." : activePermissions}</span>
        </div>

        <div className="glass-panel stat-card">
          <div className="stat-header">
            <span>STORAGE CONSUMED</span>
            <Database style={{ width: "16px", height: "16px", color: "var(--color-warning)" }} />
          </div>
          <span className="stat-value">{formattedStorage} <span style={{ fontSize: "1rem" }}>KB</span></span>
        </div>
      </div>

      {/* Dynamic Status Message banner */}
      {uploadStatus && (
        <div style={{ background: "rgba(0, 242, 254, 0.05)", border: "1px solid var(--border-focus)", padding: "1rem", borderRadius: "10px", color: "var(--color-primary)", display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "2rem", animation: "slideUp 0.3s ease" }}>
          <RefreshCw style={{ width: "18px", height: "18px", animation: "spin 2s linear infinite" }} />
          <span>{uploadStatus}</span>
        </div>
      )}

      {/* Main Grid Sections */}
      <div className="sections-grid">
        {/* Left Side: Upload Form and Records Checklist */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Upload Card */}
          <div className="glass-panel" style={{ padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Upload style={{ color: "var(--color-primary)", width: "20px", height: "20px" }} />
              <span>Upload New Medical Report</span>
            </h3>
            
            <form onSubmit={handleUpload} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem" }}>
              <div>
                <div className="form-group">
                  <label className="form-label">Select Medical Report File (PDF/Image) *</label>
                  <input 
                    type="file" 
                    className="form-input" 
                    onChange={(e) => setFile(e.target.files[0])}
                    accept="application/pdf,image/*"
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Report Category *</label>
                  <select 
                    className="form-select"
                    value={recordType}
                    onChange={(e) => setRecordType(e.target.value)}
                  >
                    <option value="Diagnosis">Diagnosis</option>
                    <option value="Prescription">Prescription</option>
                    <option value="MRI">MRI</option>
                    <option value="Blood Test">Blood Test</option>
                    <option value="X-Ray">X-Ray</option>
                    <option value="Vaccination">Vaccination</option>
                    <option value="Insurance">Insurance Policy</option>
                  </select>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <div className="form-group" style={{ flex: 1, marginBottom: "1rem" }}>
                  <label className="form-label">Brief Description / Medical Notes</label>
                  <textarea 
                    className="form-input"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Provide context like Doctor name, clinical findings, dose schedules..."
                    rows="3"
                    style={{ resize: "none", height: "100%" }}
                  />
                </div>
                <button 
                  type="submit" 
                  className={`btn btn-primary ${uploading || !account ? "btn-disabled" : ""}`}
                  disabled={uploading || !account}
                  style={{ width: "100%" }}
                >
                  <Upload style={{ width: "18px", height: "18px" }} />
                  <span>{uploading ? "Uploading..." : "Sign & Upload Record"}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Records Table */}
          <div className="glass-panel" style={{ padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "1.25rem" }}>Secured Medical Folder</h3>
            
            {records.length === 0 ? (
              <div style={{ padding: "3rem 0", textAlign: "center", color: "var(--text-muted)" }}>
                No medical reports uploaded yet. Use the upload panel to add your first record.
              </div>
            ) : (
              <div className="table-container">
                <table className="custom-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>File Name</th>
                      <th>Size</th>
                      <th>Uploaded By</th>
                      <th>Integrity Status</th>
                      <th style={{ textAlign: "right" }}>Download</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => {
                      const sizeKb = (r.fileSize / 1024).toFixed(1);
                      const isUploaderDoctor = r.doctor !== null;
                      const uploaderName = isUploaderDoctor ? `Dr. ${r.doctor.name}` : "Patient (Self)";

                      // Check verification badge status
                      const integrityStatus = verificationMap[r._id];

                      return (
                        <tr key={r._id}>
                          <td>
                            <span className="badge badge-pending" style={{ fontWeight: "700" }}>{r.recordType}</span>
                          </td>
                          <td style={{ fontWeight: "500", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.fileName}>
                            {r.fileName}
                          </td>
                          <td style={{ color: "var(--text-muted)" }}>{sizeKb} KB</td>
                          <td>
                            <span style={{ fontSize: "0.85rem" }}>{uploaderName}</span>
                          </td>
                          <td>
                            {integrityStatus === "VERIFIED" && (
                              <span className="badge badge-success" style={{ gap: "0.25rem" }}>
                                <CheckCircle style={{ width: "12px", height: "12px" }} /> Secured
                              </span>
                            )}
                            {integrityStatus === "FAILED" && (
                              <span className="badge badge-danger" style={{ gap: "0.25rem" }}>
                                <XCircle style={{ width: "12px", height: "12px" }} /> Modified
                              </span>
                            )}
                            {integrityStatus === "PENDING" && (
                              <span className="badge badge-warning" style={{ gap: "0.25rem" }}>
                                <RefreshCw style={{ width: "12px", height: "12px", animation: "spin 1s linear infinite" }} /> Checking
                              </span>
                            )}
                            {!integrityStatus && (
                              <span className="badge" style={{ gap: "0.25rem", color: "var(--text-muted)", border: "1px solid var(--border-color)" }}>
                                <HelpCircle style={{ width: "12px", height: "12px" }} /> Unchecked
                              </span>
                            )}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            <button 
                              onClick={() => handleDownload(r._id, r.sha256Hash, r.fileName)}
                              className="btn btn-secondary"
                              style={{ padding: "0.35rem", borderRadius: "4px" }}
                              title="Download & Verify Integrity"
                            >
                              <Download style={{ width: "14px", height: "14px" }} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Doctor Access Control list & Activity Timeline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          {/* Access Control List Panel */}
          <div className="glass-panel" style={{ padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>Hospital Access Control</h3>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
              Authorizing doctors lists their keys on Ethereum
            </p>

            {doctors.length === 0 ? (
              <div style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "1.5rem 0" }}>
                No approved doctors found in system database.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                {doctors.map((doc) => {
                  const docWallet = doc.user?.walletAddress;
                  const hasAccess = accessMap[docWallet] || false;
                  
                  return (
                    <div 
                      key={doc._id} 
                      style={{ 
                        display: "flex", 
                        alignItems: "center", 
                        justifyContent: "space-between", 
                        padding: "0.75rem", 
                        background: "rgba(255, 255, 255, 0.02)", 
                        border: "1px solid var(--border-color)", 
                        borderRadius: "8px" 
                      }}
                    >
                      <div style={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontWeight: "600", fontSize: "0.9rem" }}>Dr. {doc.user?.name}</span>
                        <span style={{ fontSize: "0.75rem", color: "var(--color-primary)" }}>{doc.specialization}</span>
                        <span style={{ fontSize: "0.65rem", fontFamily: "monospace", color: "var(--text-muted)" }}>
                          {docWallet ? `${docWallet.substring(0, 8)}...` : "Wallet Not Linked"}
                        </span>
                      </div>

                      <div>
                        {hasAccess ? (
                          <button 
                            onClick={() => handleRevokeAccess(docWallet, doc.user?.name)}
                            className={`btn btn-danger ${!account || !docWallet ? "btn-disabled" : ""}`}
                            disabled={!account || !docWallet}
                            style={{ padding: "0.35rem 0.75rem", fontSize: "0.75rem" }}
                          >
                            Revoke Access
                          </button>
                        ) : (
                          <button 
                            onClick={() => handleGrantAccess(docWallet, doc.user?.name)}
                            className={`btn btn-success ${!account || !docWallet ? "btn-disabled" : ""}`}
                            disabled={!account || !docWallet}
                            style={{ padding: "0.35rem 0.75rem", fontSize: "0.75rem" }}
                          >
                            Grant Access
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Activity Timeline sidebar */}
          <Timeline records={records} />

        </div>
      </div>
    </div>
  );
};

export default PatientDashboard;
