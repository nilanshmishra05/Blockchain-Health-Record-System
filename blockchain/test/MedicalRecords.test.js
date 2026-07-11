const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("MedicalRecords Contract", function () {
  let MedicalRecords;
  let medicalRecords;
  let owner;      // patient
  let doctor;     // authorized doctor
  let doctor2;    // unauthorized doctor
  let other;      // another user

  beforeEach(async function () {
    [owner, doctor, doctor2, other] = await ethers.getSigners();

    MedicalRecords = await ethers.getContractFactory("MedicalRecords");
    medicalRecords = await MedicalRecords.deploy();
    await medicalRecords.waitForDeployment();
  });

  describe("Access Control", function () {
    it("Should allow a patient to access their own records by default", async function () {
      expect(await medicalRecords.hasAccess(owner.address, owner.address)).to.equal(true);
    });

    it("Should not allow a doctor to access records without authorization", async function () {
      expect(await medicalRecords.hasAccess(owner.address, doctor.address)).to.equal(false);
    });

    it("Should allow a patient to grant access to a doctor", async function () {
      await expect(medicalRecords.connect(owner).grantAccess(doctor.address))
        .to.emit(medicalRecords, "AccessGranted")
        .withArgs(owner.address, doctor.address, anyValue => true);

      expect(await medicalRecords.hasAccess(owner.address, doctor.address)).to.equal(true);
    });

    it("Should allow a patient to revoke access from a doctor", async function () {
      // Grant first
      await medicalRecords.connect(owner).grantAccess(doctor.address);
      expect(await medicalRecords.hasAccess(owner.address, doctor.address)).to.equal(true);

      // Revoke
      await expect(medicalRecords.connect(owner).revokeAccess(doctor.address))
        .to.emit(medicalRecords, "AccessRevoked")
        .withArgs(owner.address, doctor.address, anyValue => true);

      expect(await medicalRecords.hasAccess(owner.address, doctor.address)).to.equal(false);
    });
  });

  describe("Record Uploads", function () {
    const ipfsCid = "QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco";
    const sha256Hash = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";
    const fileName = "blood_report.pdf";
    const fileType = "Blood Test";

    it("Should allow the patient to upload their own record", async function () {
      await expect(
        medicalRecords
          .connect(owner)
          .addRecord(owner.address, ipfsCid, sha256Hash, fileName, fileType)
      )
        .to.emit(medicalRecords, "RecordUploaded")
        .withArgs(
          owner.address,
          ipfsCid,
          sha256Hash,
          fileName,
          fileType,
          anyValue => true,
          owner.address
        );

      const records = await medicalRecords.connect(owner).getRecords(owner.address);
      expect(records.length).to.equal(1);
      expect(records[0].ipfsCid).to.equal(ipfsCid);
      expect(records[0].sha256Hash).to.equal(sha256Hash);
      expect(records[0].fileName).to.equal(fileName);
      expect(records[0].fileType).to.equal(fileType);
      expect(records[0].uploadedBy).to.equal(owner.address);
    });

    it("Should allow an authorized doctor to upload a record for a patient", async function () {
      // Grant access to doctor
      await medicalRecords.connect(owner).grantAccess(doctor.address);

      // Doctor uploads record
      await expect(
        medicalRecords
          .connect(doctor)
          .addRecord(owner.address, ipfsCid, sha256Hash, fileName, fileType)
      )
        .to.emit(medicalRecords, "RecordUploaded")
        .withArgs(
          owner.address,
          ipfsCid,
          sha256Hash,
          fileName,
          fileType,
          anyValue => true,
          doctor.address
        );

      const records = await medicalRecords.connect(owner).getRecords(owner.address);
      expect(records.length).to.equal(1);
      expect(records[0].uploadedBy).to.equal(doctor.address);
    });

    it("Should reject uploads from unauthorized doctors", async function () {
      await expect(
        medicalRecords
          .connect(doctor2)
          .addRecord(owner.address, ipfsCid, sha256Hash, fileName, fileType)
      ).to.be.revertedWith("MedicalRecords: Access denied. Not authorized.");
    });
  });
});
