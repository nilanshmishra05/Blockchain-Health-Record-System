import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { Web3Context } from "../context/Web3Context";
import NotificationCenter from "./NotificationCenter";
import { LogOut, Wallet, ShieldAlert } from "lucide-react";

const Navbar = () => {
  const { user, logout } = useContext(AuthContext);
  const { account, connectWallet } = useContext(Web3Context);

  const getRoleLabel = (role) => {
    switch (role) {
      case "admin":
        return <span className="badge badge-rejected">SYSTEM ADMIN</span>;
      case "doctor":
        return <span className="badge badge-approved">DOCTOR</span>;
      case "patient":
        return <span className="badge badge-verified">PATIENT</span>;
      default:
        return null;
    }
  };

  const truncateAddress = (addr) => {
    if (!addr) return "";
    return `${addr.substring(0, 6)}...${addr.substring(addr.length - 4)}`;
  };

  return (
    <nav className="navbar">
      <div className="logo" onClick={() => window.location.href = "/"}>
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ width: "24px", height: "24px", color: "var(--color-primary)" }}>
          <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
        </svg>
        <span>HealthLedger</span>
      </div>

      {user && (
        <div className="nav-actions">
          {/* User Profile Info */}
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ fontSize: "0.85rem", color: "var(--text-muted)", display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
              <span style={{ fontWeight: "600", color: "var(--text-main)" }}>{user.name}</span>
              <span>{user.email}</span>
            </span>
            {getRoleLabel(user.role)}
          </div>

          {/* MetaMask Wallet Connection Button */}
          {user.role !== "admin" && (
            <div>
              {account ? (
                <div 
                  className="badge badge-success"
                  style={{ display: "flex", alignItems: "center", gap: "0.35rem", cursor: "pointer" }}
                  title={account}
                >
                  <Wallet style={{ width: "14px", height: "14px" }} />
                  <span>{truncateAddress(account)}</span>
                </div>
              ) : (
                <button 
                  onClick={connectWallet} 
                  className="btn btn-secondary" 
                  style={{ padding: "0.35rem 0.75rem", fontSize: "0.8rem", borderRadius: "50px", display: "flex", alignItems: "center", gap: "0.35rem" }}
                >
                  <Wallet style={{ width: "14px", height: "14px" }} /> Connect Wallet
                </button>
              )}
            </div>
          )}

          {/* Live Notification Bell */}
          <NotificationCenter />

          {/* Logout Button */}
          <button 
            onClick={logout} 
            className="btn btn-secondary" 
            style={{ padding: "0.45rem", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center" }}
            title="Log Out"
          >
            <LogOut style={{ width: "16px", height: "16px", color: "var(--color-danger)" }} />
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
