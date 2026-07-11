import React, { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { QrCode, ScanLine, X, Copy, Check } from "lucide-react";

const QrCodeDisplay = ({ patient }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const qrValue = JSON.stringify({
    uid: patient._id,
    name: patient.name,
    email: patient.email,
    wallet: patient.walletAddress || "none"
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(patient._id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <button 
        onClick={() => setIsOpen(true)} 
        className="btn btn-secondary"
        style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}
      >
        <QrCode style={{ width: "18px", height: "18px", color: "var(--color-primary)" }} />
        <span>Generate Hospital QR</span>
      </button>

      {isOpen && (
        <div className="modal-overlay">
          <div className="modal-content glass-panel" style={{ textAlign: "center", background: "#0e1322", maxWidth: "400px" }}>
            <button className="modal-close" onClick={() => setIsOpen(false)}>
              <X style={{ width: "20px", height: "20px" }} />
            </button>

            <h3 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>Your Health Passport QR</h3>
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>
              Show this QR code to authorized doctors or clinics to grant them access or share your profile details.
            </p>

            <div style={{ background: "white", padding: "1.5rem", borderRadius: "12px", display: "inline-block", boxShadow: "0 0 25px rgba(0, 242, 254, 0.2)", marginBottom: "1.5rem" }}>
              <QRCodeSVG 
                value={qrValue}
                size={200}
                bgColor={"#FFFFFF"}
                fgColor={"#0e1322"}
                level={"H"}
                includeMargin={false}
              />
            </div>

            <div style={{ background: "rgba(255,255,255,0.03)", padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--border-color)", display: "flex", justifyContent: "space-between", alignItems: "center", textLeft: "left" }}>
              <div style={{ textAlign: "left" }}>
                <span style={{ fontSize: "0.65rem", color: "var(--text-muted)", display: "block" }}>DEMO PATIENT ID</span>
                <span style={{ fontSize: "0.8rem", fontFamily: "monospace", color: "var(--color-primary)" }}>{patient._id}</span>
              </div>
              <button 
                onClick={handleCopy}
                style={{ background: "transparent", border: "none", color: copied ? "var(--color-secondary)" : "var(--text-muted)", cursor: "pointer" }}
                title="Copy Patient ID"
              >
                {copied ? <Check style={{ width: "16px", height: "16px" }} /> : <Copy style={{ width: "16px", height: "16px" }} />}
              </button>
            </div>

            <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: "1rem", fontStyle: "italic", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.25rem" }}>
              <ScanLine style={{ width: "12px", height: "12px", color: "var(--color-primary)" }} /> Scanning simulates profile extraction.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default QrCodeDisplay;
