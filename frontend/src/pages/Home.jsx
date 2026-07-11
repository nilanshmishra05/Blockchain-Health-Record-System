import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import PatientDashboard from "../dashboards/PatientDashboard";
import DoctorDashboard from "../dashboards/DoctorDashboard";
import AdminDashboard from "../dashboards/AdminDashboard";
import Navbar from "../components/Navbar";
import { ShieldCheck, Database, HardDrive, Key, UserCheck, ArrowRight } from "lucide-react";

const Home = () => {
  const { user } = useContext(AuthContext);

  // If logged in, render the corresponding dashboard directly
  if (user) {
    return (
      <div className="app-container">
        <Navbar />
        {user.role === "patient" && <PatientDashboard />}
        {user.role === "doctor" && <DoctorDashboard />}
        {user.role === "admin" && <AdminDashboard />}
      </div>
    );
  }

  // Else, show beautiful landing page
  return (
    <div className="app-container" style={{ minHeight: "100vh" }}>
      <header className="navbar">
        <div className="logo">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: "24px", height: "24px", color: "var(--color-primary)" }}>
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
          <span>HealthLedger</span>
        </div>
        <div style={{ display: "flex", gap: "1rem" }}>
          <a href="/login" className="btn btn-secondary" style={{ padding: "0.5rem 1.25rem", fontSize: "0.9rem" }}>Log In</a>
          <a href="/register" className="btn btn-primary" style={{ padding: "0.5rem 1.25rem", fontSize: "0.9rem" }}>Get Started</a>
        </div>
      </header>

      <main style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center", padding: "4rem 2rem", position: "relative" }}>
        
        {/* Glow Spheres */}
        <div style={{ position: "absolute", top: "10%", left: "15%", width: "250px", height: "250px", borderRadius: "50%", background: "radial-gradient(circle, rgba(0, 242, 254, 0.08) 0%, transparent 70%)", filter: "blur(40px)", pointerEvents: "none" }}></div>
        <div style={{ position: "absolute", bottom: "10%", right: "15%", width: "300px", height: "300px", borderRadius: "50%", background: "radial-gradient(circle, rgba(0, 255, 135, 0.06) 0%, transparent 70%)", filter: "blur(40px)", pointerEvents: "none" }}></div>

        {/* Hero Section */}
        <div style={{ textAlign: "center", maxWidth: "800px", marginBottom: "4rem", zIndex: 1 }}>
          <span style={{ color: "var(--color-primary)", fontWeight: "700", textTransform: "uppercase", fontSize: "0.85rem", letterSpacing: "0.15em", display: "inline-block", border: "1px solid rgba(0, 242, 254, 0.2)", padding: "0.35rem 1rem", borderRadius: "50px", background: "rgba(0, 242, 254, 0.03)", marginBottom: "1.5rem" }}>
            Secured by Ethereum Smart Contracts
          </span>
          <h1 style={{ fontSize: "3.5rem", fontWeight: "800", lineHeight: "1.1", marginBottom: "1.5rem", fontFamily: "var(--font-title)" }}>
            The Future of Decentralized <br />
            <span style={{ background: "linear-gradient(to right, #00f2fe, #4facfe)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>Medical Record Systems</span>
          </h1>
          <p style={{ fontSize: "1.15rem", color: "var(--text-muted)", marginBottom: "2.5rem", lineHeight: "1.6" }}>
            A secure, role-based medical storage system. Patient profiles are cryptographically linked, and access permissions are managed directly on the blockchain.
          </p>
          <div style={{ display: "flex", gap: "1rem", justifyContent: "center" }}>
            <a href="/register" className="btn btn-primary" style={{ padding: "0.9rem 2rem", fontSize: "1.05rem" }}>
              Create Account <ArrowRight style={{ width: "18px", height: "18px" }} />
            </a>
            <a href="/login" className="btn btn-secondary" style={{ padding: "0.9rem 2rem", fontSize: "1.05rem" }}>
              Access Dashboard
            </a>
          </div>
        </div>

        {/* Features Grid */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1.5rem", maxWidth: "1200px", width: "100%", zIndex: 1 }}>
          
          <div className="glass-panel" style={{ padding: "2rem" }}>
            <div style={{ background: "rgba(0, 242, 254, 0.08)", width: "45px", height: "45px", borderRadius: "10px", display: "flex", alignItems: "center", justify: "center", marginBottom: "1.25rem" }}>
              <Key style={{ color: "var(--color-primary)", width: "24px", height: "24px" }} />
            </div>
            <h3 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Role-Based Dashboards</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: "1.5" }}>
              Custom interfaces tailored specifically for Patients, Doctors, and Hospital Admins.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: "2rem" }}>
            <div style={{ background: "rgba(0, 255, 135, 0.08)", width: "45px", height: "45px", borderRadius: "10px", display: "flex", alignItems: "center", justify: "center", marginBottom: "1.25rem" }}>
              <ShieldCheck style={{ color: "var(--color-secondary)", width: "24px", height: "24px" }} />
            </div>
            <h3 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Smart Contract Consent</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: "1.5" }}>
              Patients retain absolute authority. Instantly grant or revoke file access rights to doctors on the Ethereum network.
            </p>
          </div>

          <div className="glass-panel" style={{ padding: "2rem" }}>
            <div style={{ background: "rgba(246, 211, 101, 0.08)", width: "45px", height: "45px", borderRadius: "10px", display: "flex", alignItems: "center", justify: "center", marginBottom: "1.25rem" }}>
              <Database style={{ color: "var(--color-warning)", width: "24px", height: "24px" }} />
            </div>
            <h3 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>IPFS Off-Chain Storage</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", lineHeight: "1.5" }}>
              Heavy PDF/image files are stored on IPFS. Only immutable cryptographic SHA-256 integrity hashes reside on-chain.
            </p>
          </div>

        </div>
      </main>
      
      <footer style={{ borderTop: "1px solid var(--border-color)", padding: "1.5rem 2rem", textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
        © 2026 HealthLedger - Open Source Decentralized Health System. Labeled for Demo/Hackathon placement portfolios.
      </footer>
    </div>
  );
};

export default Home;
