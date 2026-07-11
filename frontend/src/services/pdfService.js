import { jsPDF } from "jspdf";

/**
 * Generates a medical history PDF file for the patient.
 * @param {object} patient - User object containing patient details
 * @param {Array} records - Array of medical records metadata
 */
export const generateMedicalHistoryPdf = (patient, records) => {
  const doc = new jsPDF();

  // Add Theme Accent Line
  doc.setDrawColor(0, 242, 254);
  doc.setLineWidth(1.5);
  doc.line(10, 10, 200, 10);

  // Title Section
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(10, 13, 22);
  doc.text("HEALTHLEDGER PORTABLE REPORT", 14, 25);

  doc.setFontSize(10);
  doc.setFont("Helvetica", "normal");
  doc.setTextColor(100, 100, 100);
  doc.text("Decentralized Medical Record Cryptographic Summary", 14, 30);
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 35);

  // Patient Profile Section
  doc.setFillColor(243, 244, 246);
  doc.rect(14, 42, 182, 38, "F");

  doc.setFont("Helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(17, 24, 39);
  doc.text("PATIENT INFORMATION (DEMO ONLY)", 20, 48);

  doc.setFont("Helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(55, 65, 81);
  doc.text(`Name: ${patient.name}`, 20, 56);
  doc.text(`Email: ${patient.email}`, 20, 62);
  doc.text(`Phone: ${patient.phone || "N/A"}`, 20, 68);
  doc.text(`National ID (Demo): ${patient.nationalId || "N/A"}`, 20, 74);

  doc.text(`Wallet Address: ${patient.walletAddress || "Not connected"}`, 110, 56);
  doc.text(`Role Status: Verified Account`, 110, 62);
  doc.text(`Records Count: ${records.length}`, 110, 68);

  // Records Table Section Header
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(17, 24, 39);
  doc.text("SECURED MEDICAL RECORDS HISTORY", 14, 92);

  // Table header
  let startY = 100;
  doc.setFillColor(18, 24, 43);
  doc.rect(14, startY, 182, 8, "F");
  
  doc.setFont("Helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text("Date", 16, startY + 5);
  doc.text("Record Type", 45, startY + 5);
  doc.text("File Name", 90, startY + 5);
  doc.text("Uploader", 155, startY + 5);

  doc.setFont("Helvetica", "normal");
  doc.setTextColor(55, 65, 81);
  
  let currentY = startY + 8;
  
  records.forEach((record, index) => {
    // Check page boundaries
    if (currentY > 270) {
      doc.addPage();
      // Draw header again on new page
      doc.setDrawColor(0, 242, 254);
      doc.line(10, 10, 200, 10);
      currentY = 20;
    }

    // Row alternating background
    if (index % 2 === 0) {
      doc.setFillColor(249, 250, 251);
      doc.rect(14, currentY, 182, 22, "F");
    }

    const dateStr = new Date(record.createdAt).toLocaleDateString();
    const uploaderStr = record.doctor ? `Dr. ${record.doctor.name}` : "Patient (Self)";

    doc.setFont("Helvetica", "bold");
    doc.setTextColor(17, 24, 39);
    doc.text(dateStr, 16, currentY + 6);
    doc.text(record.recordType, 45, currentY + 6);
    doc.setFont("Helvetica", "normal");
    doc.setTextColor(55, 65, 81);
    doc.text(record.fileName.length > 30 ? record.fileName.substring(0, 28) + "..." : record.fileName, 90, currentY + 6);
    doc.text(uploaderStr, 155, currentY + 6);

    // Write hashes beneath
    doc.setFontSize(7);
    doc.setTextColor(107, 114, 128);
    doc.text(`IPFS CID: ${record.ipfsCid}`, 16, currentY + 12);
    doc.text(`SHA-256: ${record.sha256Hash}`, 16, currentY + 17);
    
    // Line separator
    doc.setDrawColor(229, 231, 235);
    doc.setLineWidth(0.5);
    doc.line(14, currentY + 22, 196, currentY + 22);

    doc.setFontSize(10);
    currentY += 22;
  });

  // Footer / Verification instructions
  if (currentY > 260) {
    doc.addPage();
    currentY = 20;
  }
  
  doc.setFont("Helvetica", "oblique");
  doc.setFontSize(8);
  doc.setTextColor(156, 163, 175);
  doc.text("Blockchain security stamp: All CIDs and SHA-256 hashes are immutable records stored", 14, currentY + 15);
  doc.text("and checked via the Ethereum virtual network smart contract. Integrity validation is performed natively.", 14, currentY + 20);

  // Save the PDF
  doc.save(`${patient.name.toLowerCase().replace(/\s+/g, "_")}_medical_history.pdf`);
};
