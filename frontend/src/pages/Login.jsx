import React, { useState, useContext, useEffect } from "react";
import { AuthContext } from "../context/AuthContext";
import { LogIn, ShieldAlert } from "lucide-react";

const Login = () => {
  const { login, user } = useContext(AuthContext);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      window.location.href = "/";
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Please fill in all fields");
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password);
      // Redirect handled by AuthContext trigger -> useEffect
      window.location.href = "/";
    } catch (err) {
      setError(err.message || "Failed to log in. Please check credentials.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: "1.5rem", position: "relative" }}>
      
      {/* Back glow */}
      <div style={{ position: "absolute", width: "400px", height: "400px", background: "radial-gradient(circle, rgba(0, 242, 254, 0.05) 0%, transparent 70%)", filter: "blur(50px)", pointerEvents: "none" }}></div>

      <div className="glass-panel glass-panel-glow" style={{ width: "100%", maxWidth: "420px", padding: "2.5rem 2rem", zIndex: 1, background: "#0b0f1a" }}>
        
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "2rem" }}>
          <div style={{ display: "inline-flex", background: "rgba(0, 242, 254, 0.08)", padding: "0.75rem", borderRadius: "50%", marginBottom: "0.75rem" }}>
            <LogIn style={{ width: "24px", height: "24px", color: "var(--color-primary)" }} />
          </div>
          <h2 style={{ fontSize: "1.75rem", fontWeight: "700" }}>Account Login</h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "0.25rem" }}>
            Access your secure health profile
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div style={{ background: "rgba(255, 8, 68, 0.08)", border: "1px solid rgba(255, 8, 68, 0.2)", padding: "0.75rem", borderRadius: "8px", color: "var(--color-danger)", fontSize: "0.85rem", display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "1.25rem" }}>
            <ShieldAlert style={{ width: "16px", height: "16px", flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input 
              type="email" 
              className="form-input" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@provider.com"
              required 
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input 
              type="password" 
              className="form-input" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required 
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: "100%", marginTop: "1rem" }}
            disabled={isLoading}
          >
            {isLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {/* Footer */}
        <p style={{ textAlign: "center", fontSize: "0.85rem", color: "var(--text-muted)", marginTop: "2rem" }}>
          New to HealthLedger?{" "}
          <a href="/register" style={{ color: "var(--color-primary)", textDecoration: "none", fontWeight: "600" }}>
            Create Account
          </a>
        </p>

      </div>
    </div>
  );
};

export default Login;
