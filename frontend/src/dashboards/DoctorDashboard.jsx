import React, { useState, useEffect, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { Web3Context } from "../context/Web3Context";
import { api } from "../api/client";
import { calculateSHA256 } from "../utils/verifyHash";
import { 
  Search, 
  User, 
  FileText, 
  Lock, 
  CheckCircle, 
  XCircle, 
  Upload, 
  Download, 
  RefreshCw,
  Wallet,
  ShieldAlert
} from "lucide-react";
import confetti from "canvas-confetti";

const DoctorDashboard = () => {
  const { user, updateProfile } = useContext(AuthContext);
  const { account, addRecordOnChain, hasAccessOnChain } = useContext(Web3Context);

  const [doctorStatus, setDoctorStatus] = useState("Pending");
  const [profileLoading, setProfileLoading] = useState(true);

  // Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFilter, setSearchFilter] = useState("all");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Selected Patient States
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patientRecords, setPatientRecords] = useState([]);
  const [hasBlockchainAccess, setHasBlockchainAccess] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);

  // Upload report states for patient
  const [file, setFile] = useState(null);
  const [recordType, setRecordType] = useState("Diagnosis");
  const [description, setDescription] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");

  // Verification States
  const [verificationMap, setVerificationMap] = useState({}); // { [recordId]: 'VERIFIED' | 'FAILED' }

  // Sync profile details and approval status from database
  const syncProfile = async () => {
    try {
      const data = await api.get("/api/auth/me");
      if (data.doctorProfile) {
        setDoctorStatus(data.doctorProfile.status);
      }
    } catch (err) {
      console.error("Failed to sync profile:", err.message);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    syncProfile();
  }, [user]);

  // Check access to selected patient
  const checkPatientAccess = async () => {
    if (!selectedPatient || !account) return;
    setCheckingAccess(true);
    try {
      const access = await hasAccessOnChain(selectedPatient.walletAddress, account);
      setHasBlockchainAccess(access);
      
      if (access) {
        // Fetch patient records
        const data = await api.get(`/api/records/patient/${selectedPatient._id}`);
        setPatientRecords(data || []);
      } else {
        setPatientRecords([]);
      }
    } catch (err) {
      console.error("Error checking patient access:", err.message);
      setHasBlockchainAccess(false);
    } finally {
      setCheckingAccess(false);
    }
  };

  useEffect(() => {
    checkPatientAccess();
  }, [selectedPatient, account]);

  const handleWalletSync = async () => {
    if (!account) {
      alert("Please connect MetaMask wallet first.");
      return;
    }

    try {
      await updateProfile({ walletAddress: account });
      alert("Wallet address successfully linked to your profile!");
      syncProfile();
    } catch (err) {
      console.error("Failed to link wallet:", err.message);
      alert(`Linking failed: ${err.message}`);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setSearching(true);
    setSelectedPatient(null); // Clear selected patient
    try {
      const filterParam = searchFilter === "all" ? "" : `&filter=${searchFilter}`;
      const data = await api.get(`/api/doctors/search-patients?q=${searchQuery}${filterParam}`);
      setSearchResults(data || []);
    } catch (err) {
      console.error("Search failed:", err.message);
      alert(err.message);
    } finally {
      setSearching(false);
    }
  };

  const handleUploadReport = async (e) => {
    e.preventDefault();
    if (!file) {
      alert("Please select a file to upload");
      return;
    }
    if (!account) {
      alert("Please connect MetaMask wallet to write record metadata.");
      return;
    }

    setUploading(true);
    setUploadStatus("Step 1/2: Uploading file to IPFS...");

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("patientId", selectedPatient._id);
      formData.append("recordType", recordType);
      formData.append("description", description);

      const response = await api.post("/api/records/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });

      const { ipfsCid, sha256Hash, fileName } = response.record;

      setUploadStatus("Step 2/2: Confirm transaction in MetaMask to secure record...");

      // Write transaction to Solidity smart contract on blockchain
      await addRecordOnChain(
        selectedPatient.walletAddress,
        ipfsCid,
        sha256Hash,
        fileName,
        recordType
      );

      setUploadStatus("✅ Record successfully uploaded and registered on-chain!");
      
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 }
      });

      setFile(null);
      setDescription("");

      setTimeout(() => setUploadStatus(""), 4000);
      
      // Reload patient records
      const updatedRecords = await api.get(`/api/records/patient/${selectedPatient._id}`);
      setPatientRecords(updatedRecords || []);
    } catch (err) {
      console.error(err);
      setUploadStatus(`Error: ${err.message || "Upload failed."}`);
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (recordId, expectedHash, fileName) => {
    setVerificationMap(prev => ({ ...prev, [recordId]: "PENDING" }));
    try {
      const blob = await api.get(`/api/records/download/${recordId}`);
      const computedHash = await calculateSHA256(blob);

      if (computedHash === expectedHash) {
        setVerificationMap(prev => ({ ...prev, [recordId]: "VERIFIED" }));
        confetti({
          particleCount: 30,
          spread: 40,
          colors: ["#00ff87", "#60efa0"]
        });
      } else {
        setVerificationMap(prev => ({ ...prev, [recordId]: "FAILED" }));
      }

      // Download link hook
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", fileName);
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
    } catch (err) {
      console.error("Integrity check download error:", err.message);
      alert(`Integrity check failed: ${err.message}`);
      setVerificationMap(prev => ({ ...prev, [recordId]: "FAILED" }));
    }
  };

  if (profileLoading) {
    return <div style={{ color: "var(--text-muted)", padding: "4rem", textAlign: "center" }}>Checking status...</div>;
  }

  // Bar access if profile is anything other than approved
  if (doctorStatus !== "Approved") {
    return (
      <div className="main-content" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "80vh" }}>
        <div className="glass-panel" style={{ maxWidth: "500px", padding: "2.5rem", textAlign: "center" }}>
          <ShieldAlert style={{ width: "50px", height: "50px", color: "var(--color-warning)", marginBottom: "1rem" }} />
          <h2 style={{ fontSize: "1.5rem", marginBottom: "0.5rem" }}>Verification Pending</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", lineHeight: "1.6" }}>
            Your doctor profile is currently <strong>{doctorStatus}</strong>. An administrator must approve your medical license number and credentials before you can search patients or upload records.
          </p>
          <div style={{ marginTop: "1.5rem", padding: "0.75rem", background: "rgba(246, 211, 101, 0.05)", border: "1px solid rgba(246, 211, 101, 0.15)", borderRadius: "8px", fontSize: "0.8rem", color: "var(--color-warning)" }}>
            Current License Ref: {user.doctorProfile?.licenseNumber || "N/A"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="main-content">
      {/* Wallet Binding Check banner */}
      {user.walletAddress.toLowerCase() !== account.toLowerCase() && account && (
        <div style={{ background: "rgba(246, 211, 101, 0.08)", border: "1px solid rgba(246, 211, 101, 0.2)", padding: "1rem", borderRadius: "10px", color: "var(--color-warning)", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "2rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <Wallet style={{ width: "24px", height: "24px" }} />
            <span>
              <strong>Wallet Desync:</strong> Connected wallet ({account.substring(0, 6)}...) doesn't match database profile. Update database profile to link this wallet so patients can search and grant you access.
            </span>
          </div>
          <button onClick={handleWalletSync} className="btn btn-secondary" style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem" }}>
            Update Profile Wallet
          </button>
        </div>
      )}

      {/* Header */}
      <div style={{ marginBottom: "2.5rem" }}>
        <h2 style={{ fontSize: "1.75rem" }}>Doctor Portal</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
          Search patients, review medical histories, and sign digital reports
        </p>
      </div>

      <div className="sections-grid" style={{ gridTemplateColumns: "1.2fr 2fr" }}>
        {/* Left column: Search and Search Results */}
        <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div className="glass-panel" style={{ padding: "1.5rem" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>Patient Lookup</h3>
            
            <form onSubmit={handleSearch} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
              <div style={{ display: "flex", gap: "0.5rem" }}>
                <input 
                  type="text" 
                  className="form-input" 
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Enter search keyword..."
                  required
                />
                <button type="submit" className="btn btn-primary" style={{ padding: "0.75rem" }}>
                  <Search style={{ width: "18px", height: "18px" }} />
                </button>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Search Criteria Filter</label>
                <select 
                  className="form-select"
                  value={searchFilter}
                  onChange={(e) => setSearchFilter(e.target.value)}
                >
                  <option value="all">Search All Fields</option>
                  <option value="name">Patient Name</option>
                  <option value="email">Email Address</option>
                  <option value="phone">Phone Number</option>
                  <option value="wallet">Wallet Address</option>
                  <option value="id">Patient User ID</option>
                </select>
              </div>
            </form>
          </div>

          {/* Search Results list */}
          <div className="glass-panel" style={{ padding: "1.5rem", flex: 1, minHeight: "300px" }}>
            <h3 style={{ fontSize: "1.1rem", marginBottom: "1rem" }}>Lookup Results</h3>
            {searching ? (
              <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem 0" }}>Searching...</div>
            ) : searchResults.length === 0 ? (
              <div style={{ color: "var(--text-muted)", textAlign: "center", padding: "2rem 0", fontSize: "0.85rem" }}>
                No patient match found. Try entering alternative parameters.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                {searchResults.map((pat) => (
                  <div 
                    key={pat._id} 
                    onClick={() => setSelectedPatient(pat)}
                    className="glass-panel"
                    style={{ 
                      padding: "0.75rem 1rem", 
                      cursor: "pointer", 
                      background: selectedPatient?._id === pat._id ? "rgba(0, 242, 254, 0.05)" : "rgba(255,255,255,0.01)",
                      borderColor: selectedPatient?._id === pat._id ? "var(--color-primary)" : "var(--border-color)",
                    }}
                  >
                    <div style={{ fontWeight: "600", fontSize: "0.95rem" }}>{pat.name}</div>
                    <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", display: "block" }}>{pat.email}</span>
                    <span style={{ fontSize: "0.65rem", fontFamily: "monospace", color: "var(--color-primary)" }}>{pat.walletAddress ? `${pat.walletAddress.substring(0, 16)}...` : "No Wallet Linked"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: Patient details and medical folder (protected) */}
        <div>
          {!selectedPatient ? (
            <div className="glass-panel" style={{ display: "flex", height: "100%", alignItems: "center", justifyContent: "center", flexDirection: "column", color: "var(--text-muted)", padding: "4rem", minHeight: "450px" }}>
              <User style={{ width: "40px", height: "40px", marginBottom: "1rem" }} />
              <h3>No Patient Selected</h3>
              <p style={{ fontSize: "0.85rem", marginTop: "0.25rem", textAlign: "center" }}>
                Select a patient from the lookup checklist to request blockchain access.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              {/* Profile Overview */}
              <div className="glass-panel" style={{ padding: "1.5rem" }}>
                <h3 style={{ fontSize: "1.25rem", marginBottom: "0.75rem" }}>Patient File: {selectedPatient.name}</h3>
                
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem 1.5rem", fontSize: "0.85rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "1rem", marginBottom: "1rem" }}>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Email:</span> {selectedPatient.email}
                  </div>
                  <div>
                    <span style={{ color: "var(--text-muted)" }}>Phone:</span> {selectedPatient.phone || "N/A"}
                  </div>
                  <div style={{ gridColumn: "span 2" }}>
                    <span style={{ color: "var(--text-muted)" }}>Wallet:</span> <span style={{ fontFamily: "monospace" }}>{selectedPatient.walletAddress || "None"}</span>
                  </div>
                </div>

                {checkingAccess ? (
                  <div style={{ textAlign: "center", padding: "1.5rem 0", color: "var(--text-muted)" }}>Verifying blockchain consent...</div>
                ) : !hasBlockchainAccess ? (
                  <div style={{ padding: "1.5rem", background: "rgba(255, 8, 68, 0.05)", border: "1px solid rgba(255, 8, 68, 0.2)", borderRadius: "8px", color: "var(--color-danger)", textAlign: "center" }}>
                    <Lock style={{ width: "30px", height: "30px", marginBottom: "0.5rem" }} />
                    <h4 style={{ fontSize: "1rem" }}>Access Restricted</h4>
                    <p style={{ fontSize: "0.8rem", marginTop: "0.25rem", color: "var(--text-muted)" }}>
                      You do not have consent to view this patient's records. Request the patient to authorize your doctor wallet address:
                    </p>
                    <span style={{ display: "block", fontSize: "0.8rem", fontFamily: "monospace", background: "rgba(0,0,0,0.2)", padding: "0.35rem", borderRadius: "4px", marginTop: "0.5rem", border: "1px dashed var(--border-color)" }}>
                      {user.walletAddress || "Connect MetaMask to obtain address"}
                    </span>
                  </div>
                ) : (
                  <div>
                    <span className="badge badge-success" style={{ marginBottom: "1rem" }}>
                      <CheckCircle style={{ width: "12px", height: "12px" }} /> Smart Contract Consent Verified
                    </span>

                    {/* Upload Report Panel */}
                    <div style={{ background: "rgba(255,255,255,0.01)", border: "1px solid var(--border-color)", borderRadius: "8px", padding: "1.25rem", marginBottom: "1.5rem" }}>
                      <h4 style={{ fontSize: "1rem", marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
                        <Upload style={{ width: "16px", height: "16px", color: "var(--color-primary)" }} /> Add Prescription / Diagnosis
                      </h4>

                      {uploadStatus && (
                        <div style={{ background: "rgba(0, 242, 254, 0.05)", border: "1px solid var(--border-focus)", padding: "0.75rem", borderRadius: "6px", color: "var(--color-primary)", fontSize: "0.8rem", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1rem" }}>
                          <RefreshCw style={{ width: "14px", height: "14px", animation: "spin 1.5s linear infinite" }} />
                          <span>{uploadStatus}</span>
                        </div>
                      )}

                      <form onSubmit={handleUploadReport} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Report File (PDF/Image) *</label>
                            <input 
                              type="file" 
                              className="form-input" 
                              onChange={(e) => setFile(e.target.files[0])}
                              accept="application/pdf,image/*"
                              required 
                            />
                          </div>

                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Category *</label>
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
                            </select>
                          </div>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                          <div className="form-group" style={{ flex: 1, marginBottom: "0.75rem" }}>
                            <label className="form-label">Clinical Observations</label>
                            <textarea 
                              className="form-input" 
                              value={description}
                              onChange={(e) => setDescription(e.target.value)}
                              placeholder="Clinical findings, doses, recommendations..."
                              rows="3"
                              style={{ height: "100%", resize: "none" }}
                            />
                          </div>
                          
                          <button 
                            type="submit" 
                            className={`btn btn-primary ${uploading || !account ? "btn-disabled" : ""}`}
                            disabled={uploading || !account}
                          >
                            Sign & Upload
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* Patient Files List */}
                    <div>
                      <h4 style={{ fontSize: "1rem", marginBottom: "0.75rem" }}>Patient Records Folder</h4>
                      {patientRecords.length === 0 ? (
                        <div style={{ color: "var(--text-muted)", fontSize: "0.85rem", padding: "1.5rem 0", textAlign: "center" }}>
                          This folder is currently empty. Add records above.
                        </div>
                      ) : (
                        <div className="table-container" style={{ marginBottom: 0 }}>
                          <table className="custom-table" style={{ fontSize: "0.85rem" }}>
                            <thead>
                              <tr>
                                <th>Category</th>
                                <th>File Name</th>
                                <th>Uploader</th>
                                <th>Integrity</th>
                                <th style={{ textAlign: "right" }}>Download</th>
                              </tr>
                            </thead>
                            <tbody>
                              {patientRecords.map((r) => {
                                const isDoc = r.doctor !== null;
                                const uploadedBy = isDoc ? `Dr. ${r.doctor.name}` : "Patient (Self)";
                                const verifyStatus = verificationMap[r._id];

                                return (
                                  <tr key={r._id}>
                                    <td>
                                      <span className="badge badge-pending" style={{ padding: "0.2rem 0.5rem", fontSize: "0.7rem" }}>{r.recordType}</span>
                                    </td>
                                    <td style={{ maxWidth: "160px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={r.fileName}>
                                      {r.fileName}
                                    </td>
                                    <td>{uploadedBy}</td>
                                    <td>
                                      {verifyStatus === "VERIFIED" && (
                                        <span className="badge badge-success" style={{ padding: "0.2rem 0.5rem", fontSize: "0.7rem" }}>
                                          <CheckCircle style={{ width: "10px", height: "10px" }} /> OK
                                        </span>
                                      )}
                                      {verifyStatus === "FAILED" && (
                                        <span className="badge badge-danger" style={{ padding: "0.2rem 0.5rem", fontSize: "0.7rem" }}>
                                          <XCircle style={{ width: "10px", height: "10px" }} /> Bad
                                        </span>
                                      )}
                                      {verifyStatus === "PENDING" && (
                                        <span className="badge badge-warning" style={{ padding: "0.2rem 0.5rem", fontSize: "0.7rem" }}>
                                          <RefreshCw style={{ width: "10px", height: "10px", animation: "spin 1s linear" }} /> ...
                                        </span>
                                      )}
                                      {!verifyStatus && (
                                        <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>Unverified</span>
                                      )}
                                    </td>
                                    <td style={{ textAlign: "right" }}>
                                      <button 
                                        onClick={() => handleDownload(r._id, r.sha256Hash, r.fileName)}
                                        className="btn btn-secondary" 
                                        style={{ padding: "0.25rem" }}
                                      >
                                        <Download style={{ width: "12px", height: "12px" }} />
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
                )}

              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DoctorDashboard;
