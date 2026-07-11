import React from "react";

const CustomCharts = ({ records = [] }) => {
  // Aggregate record counts by record type
  const types = ["Diagnosis", "Prescription", "MRI", "Blood Test", "X-Ray", "Vaccination", "Insurance"];
  
  const typeCounts = types.reduce((acc, type) => {
    acc[type] = records.filter(r => r.recordType === type).length;
    return acc;
  }, {});

  const maxCount = Math.max(...Object.values(typeCounts), 1); // Avoid division by zero

  return (
    <div className="glass-panel" style={{ padding: "1.5rem", height: "100%" }}>
      <h3 style={{ fontSize: "1.1rem", marginBottom: "0.25rem" }}>Records Distribution</h3>
      <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>
        Distribution of stored documents by category
      </p>

      <div className="chart-container">
        {types.map((type) => {
          const count = typeCounts[type] || 0;
          // Calculate percentage height
          const heightPercent = Math.round((count / maxCount) * 80) + 5; // offset by 5 for minimal visibility

          return (
            <div key={type} className="chart-bar-wrapper">
              <div 
                className="chart-bar" 
                style={{ 
                  height: `${heightPercent}%`, 
                  background: type === "Prescription" ? "var(--secondary-gradient)" : "var(--primary-gradient)"
                }}
              >
                {/* Tooltip */}
                <div className="chart-tooltip">
                  {count} {count === 1 ? "Record" : "Records"}
                </div>
              </div>
              <span className="chart-bar-label" title={type}>
                {type.substring(0, 5)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CustomCharts;
