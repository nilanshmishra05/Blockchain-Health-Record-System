import React, { useState, useContext, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import { UserPlus, ShieldAlert, AlertTriangle } from "lucide-react";

const Register = () => {
  const { register, user } = useContext(AuthContext);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    role: "patient",
    walletAddress: "",
    phone: "",
    nationalId: "",
    specialization: "",
    licenseNumber: "",
    clinicAddress: "",
  });

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if logged in
  useEffect(() => {
    if (user) {
      window.location.href = "/";
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.name || !formData.email || !formData.password) {
      setError("Please fill in all required fields");
      return;
    }

    setIsLoading(true);
    try {
      // Package submission payload
      const payload = { ...formData };
      if (formData.role !== "doctor") {
        delete payload.specialization;
        delete payload.licenseNumber;
        delete payload.clinicAddress;
      }
      
      await register(payload);
      window.location.href = "/";
    } catch (err) {
      setError(err.message || "Failed to register. Please check input parameters.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: "2rem 1.5rem", position: "relative" }}>
      
      {/* Background glow */}
      <div style={{ position: "absolute", width: "500px", height: "500px", background: "radial-gradient(circle, rgba(0, 255, 135, 0.04) 0%, transparent 70%)", filter: "blur(60px)", pointerEvents: "none" }}></div>

      <div className="glass-panel glass-panel-glow" style={{ width: "100%", maxWidth: "560px", padding: "2.5rem 2rem", zIndex: 1, background: "#0b0f1a" }}>
        
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ display: "inline-flex", background: "rgba(0, 255, 135, 0.08)", padding: "0.75rem", borderRadius: "50%", marginBottom: "0.75rem" }}>
            <UserPlus style={{ width: "24px", height: "24px", color: "var(--color-secondary)" }} />
          </div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Create Secure Account</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
            Join HealthLedger and decentralize your health data
          </p>
        </div>

        {/* Error alert */}
        {error && (
          <div style={{ background: "rgba(255, 8, 68, 0.08)", border: "1px solid rgba(255, 8, 68, 0.2)", padding: "0.75rem", borderRadius: "8px", color: "var(--color-danger)", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
            <ShieldAlert style={{ width: "16px", height: "16px", flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="form-group">
              <label className="form-label">Full Name *</label>
              <input 
                type="text" 
                name="name"
                className="form-input" 
                value={formData.name}
                onChange={handleChange}
                placeholder="John Doe"
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Email Address *</label>
              <input 
                type="email" 
                name="email"
                className="form-input" 
                value={formData.email}
                onChange={handleChange}
                placeholder="john@example.com"
                required 
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="form-group">
              <label className="form-label">Password *</label>
              <input 
                type="password" 
                name="password"
                className="form-input" 
                value={formData.password}
                onChange={handleChange}
                placeholder="Min 6 characters"
                minLength="6"
                required 
              />
            </div>

            <div className="form-group">
              <label className="form-label">Account Role *</label>
              <select 
                name="role" 
                className="form-select"
                value={formData.role}
                onChange={handleChange}
              >
                <option value="patient">Patient (Manage & Share)</option>
                <option value="doctor">Doctor (Diagnose & Prescribe)</option>
              </select>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
            <div className="form-group">
              <label className="form-label">Phone Number (Demo)</label>
              <input 
                type="tel" 
                name="phone"
                className="form-input" 
                value={formData.phone}
                onChange={handleChange}
                placeholder="+1 (555) 000-0000"
              />
            </div>

            <div className="form-group">
              <label className="form-label">National ID (Demo Only)</label>
              <input 
                type="text" 
                name="nationalId"
                className="form-input" 
                value={formData.nationalId}
                onChange={handleChange}
                placeholder="MOCK-NID-123"
              />
            </div>
          </div>

          {/* Wallet address link (Optional at registration, can connect MetaMask later) */}
          <div className="form-group">
            <label className="form-label">MetaMask Wallet Address (Optional)</label>
            <input 
              type="text" 
              name="walletAddress"
              className="form-input" 
              value={formData.walletAddress}
              onChange={handleChange}
              placeholder="0x0000000000000000000000000000000000000000"
              style={{ fontFamily: "monospace", fontSize: "0.85rem" }}
            />
          </div>

          {/* Conditional Doctor Fields */}
          {formData.role === "doctor" && (
            <div style={{ padding: "1.25rem", background: "rgba(0, 242, 254, 0.02)", border: "1px solid rgba(0, 242, 254, 0.1)", borderRadius: "8px", margin: "1rem 0" }}>
              <h4 style={{ fontSize: "0.95rem", color: "var(--color-primary)", marginBottom: "1rem" }}>Doctor Registration Details</h4>
              
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div className="form-group">
                  <label className="form-label">Specialization *</label>
                  <input 
                    type="text" 
                    name="specialization"
                    className="form-input" 
                    value={formData.specialization}
                    onChange={handleChange}
                    placeholder="Cardiologist, Neurologist..."
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">License/Registration No. *</label>
                  <input 
                    type="text" 
                    name="licenseNumber"
                    className="form-input" 
                    value={formData.licenseNumber}
                    onChange={handleChange}
                    placeholder="LIC-998877"
                    required
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Clinic / Hospital Address</label>
                <input 
                  type="text" 
                  name="clinicAddress"
                  className="form-input" 
                  value={formData.clinicAddress}
                  onChange={handleChange}
                  placeholder="Street 101, City"
                />
              </div>
            </div>
          )}

          {/* Aadhaar Warning alert */}
          <div style={{ display: "flex", gap: "0.5rem", background: "rgba(246, 211, 101, 0.05)", border: "1px solid rgba(246, 211, 101, 0.15)", padding: "0.75rem", borderRadius: "8px", fontSize: "0.75rem", color: "var(--color-warning)", marginBottom: "1.25rem", marginTop: "1rem" }}>
            <AlertTriangle style={{ width: "16px", height: "16px", flexShrink: 0, marginTop: "1px" }} />
            <span>
              <strong>Note:</strong> HealthLedger never stores real Aadhaar or state identifiers. The National ID field is exclusively for mock test demonstration purposes.
            </span>
          </div>

          <button 
            type="submit" 
            className="btn btn-success" 
            style={{ width: "100%" }}
            disabled={isLoading}
          >
            {isLoading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        {/* Footer Link */}
        <p style={{ textAlign: "center", fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "1.5rem" }}>
          Already have an account?{" "}
          <a href="/login" style={{ color: "var(--color-secondary)", textDecoration: "none", fontWeight: "600" }}>
            Log In
          </a>
        </p>

      </div>
    </div>
  );
};

export default Register;
