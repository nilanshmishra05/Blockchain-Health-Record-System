const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying MedicalRecords contract...");

  const MedicalRecords = await hre.ethers.getContractFactory("MedicalRecords");
  const medicalRecords = await MedicalRecords.deploy();

  await medicalRecords.waitForDeployment();

  const address = await medicalRecords.getAddress();
  console.log(`MedicalRecords deployed successfully to: ${address}`);

  // Write address to frontend/src/contractAddress.json
  const addressPath = path.join(__dirname, "../../frontend/src/contractAddress.json");
  const addressData = { address: address };
  
  // Make sure frontend/src directory exists
  const dir = path.dirname(addressPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  
  fs.writeFileSync(addressPath, JSON.stringify(addressData, null, 2));
  console.log(`Address saved to: ${addressPath}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
