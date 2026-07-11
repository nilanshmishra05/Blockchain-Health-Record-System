import React from "react";
import { FileText, Award, Layers, ShieldCheck, Activity } from "lucide-react";

const Timeline = ({ records }) => {
  const getTimelineIcon = (type) => {
    const style = { width: "16px", height: "16px", color: "var(--bg-main)" };
    switch (type) {
      case "Diagnosis":
        return <Activity style={style} />;
      case "Prescription":
        return <FileText style={style} />;
      case "MRI":
      case "X-Ray":
        return <Layers style={style} />;
      case "Vaccination":
        return <Award style={style} />;
      default:
        return <FileText style={style} />;
    }
  };

  const getTimelineClass = (type) => {
    switch (type) {
      case "Diagnosis":
        return "timeline-item upload";
      case "Prescription":
        return "timeline-item access";
      default:
        return "timeline-item";
    }
  };

  const sortedRecords = [...records].sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  return (
    <div className="glass-panel" style={{ padding: "1.5rem" }}>
      <h3 style={{ fontSize: "1.1rem", marginBottom: "1.25rem", display: "flex", alignItems: "center", gap: "0.5rem" }}>
        <ShieldCheck style={{ color: "var(--color-primary)", width: "20px", height: "20px" }} />
        <span>Medical Activity Timeline</span>
      </h3>

      {sortedRecords.length === 0 ? (
        <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", textAlign: "center", padding: "1rem 0" }}>
          No recent activity found.
        </div>
      ) : (
        <div className="timeline">
          {sortedRecords.map((record) => {
            const date = new Date(record.createdAt);
            const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
            
            return (
              <div key={record._id} className={getTimelineClass(record.recordType)}>
                <span className="timeline-time">{dateStr} at {timeStr}</span>
                <h4 className="timeline-title">{record.recordType} Report Created</h4>
                <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", margin: "0.15rem 0" }}>
                  File: <span style={{ color: "var(--text-main)" }}>{record.fileName}</span>
                </p>
                <span style={{ fontSize: "0.75rem", color: "var(--color-primary)", background: "rgba(0, 242, 254, 0.05)", padding: "0.1rem 0.4rem", borderRadius: "4px" }}>
                  By: {record.doctor ? `Dr. ${record.doctor.name}` : "Patient (Self)"}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Timeline;
