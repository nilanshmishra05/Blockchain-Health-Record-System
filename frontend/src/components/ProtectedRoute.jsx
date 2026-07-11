import React, { useContext } from "react";
import { AuthContext } from "../context/AuthContext";

/**
 * Route guard component.
 * Redirects to home page or login if user is not authenticated or lacks required role.
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return (
      <div style={{
        display: "flex",
        height: "100vh",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        gap: "1rem",
        background: "#0a0d16"
      }}>
        <div style={{
          width: "40px",
          height: "40px",
          border: "4px solid rgba(0, 242, 254, 0.1)",
          borderTopColor: "#00f2fe",
          borderRadius: "50%",
          animation: "spin 1s linear infinite"
        }}></div>
        <p style={{ color: "#9ca3af", fontFamily: "sans-serif" }}>Verifying credentials...</p>
        <style>{`
          @keyframes spin { to { transform: rotate(360deg); } }
        `}</style>
      </div>
    );
  }

  // If not logged in, redirect to auth (which we handle in App.jsx redirect or inline)
  if (!user) {
    window.location.href = "/login";
    return null;
  }

  // If user role is not allowed
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div style={{
        display: "flex",
        height: "100vh",
        alignItems: "center",
        justifyContent: "center",
        flexDirection: "column",
        background: "#0a0d16",
        color: "#ff0844",
        textAlign: "center",
        padding: "2rem",
        fontFamily: "sans-serif"
      }}>
        <h2>Access Denied</h2>
        <p style={{ color: "#9ca3af", marginTop: "0.5rem" }}>
          You do not have permission to view this dashboard.
        </p>
        <button 
          onClick={() => window.location.href = "/"}
          style={{
            marginTop: "1.5rem",
            padding: "0.75rem 1.5rem",
            background: "rgba(255,255,255,0.08)",
            border: "1px solid rgba(255,255,255,0.15)",
            color: "white",
            borderRadius: "6px",
            cursor: "pointer"
          }}
        >
          Return Home
        </button>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
