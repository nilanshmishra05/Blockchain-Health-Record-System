# HealthLedger: Blockchain-Based Medical Health Record System

A secure, decentralized medical record storage, management, and sharing platform. HealthLedger enables patients to cryptographically control access to their records via Solidity smart contracts, utilizing IPFS for off-chain file storage and a Mongoose-Express API for profile metadata management.

---

## 🚀 Project Overview
In traditional healthcare systems, medical records are isolated in centralized hospital silos, making patient records hard to transfer and vulnerable to data leaks. HealthLedger addresses this using a hybrid decentralization model:
1. **Large medical documents** (PDFs, MRI scans, prescriptions, blood reports) are stored off-chain in an **IPFS** distributed repository.
2. **Access Control permissions** and **cryptographic file verification hashes** (SHA-256) are stored immutably on the **Ethereum blockchain**.
3. A patient must connect their Web3 wallet (MetaMask) to sign and grant access to a doctor. Without this signature, doctors cannot read, decrypt, or download files.

---

## ✨ Features

### 🔐 1. Patient Consent & Access Control
- **Self-Sovereign Access**: Grant access permissions to approved doctors using MetaMask.
- **Instant Revocation**: Revoking a doctor's access instantly triggers a blockchain update. The doctor immediately loses read access to the records.
- **Verification History**: Emits Ethereum log events for audits.

### 🧩 2. Integrity Verification
- **Double Hashing Protection**: Records store both the **IPFS CID** (file location pointer) and a **SHA-256 checksum** (file content validator).
- **Active Verification Badge**: Downloads automatically re-hash the file buffer in the browser and cross-examine it against the smart contract hash to display a green ✅ **File Verified** or a red ❌ **File Modified** alert.

### 📊 3. Role-Based Dashboards
- **Patient Dashboard**: Manage consent, upload reports, view history timelines, generate clinic QR check-ins, and compile/download a PDF summary report.
- **Doctor Dashboard**: Search patients by Name/Email/Phone/Wallet/ID. View records of authorized patients, and upload observations or prescriptions.
- **Admin Dashboard**: Verification center for doctor licenses, system analytics (storage, transactions, daily active counts), and masked Audit Log explorer.

### 🛡️ 4. Enterprise-Grade Security
- **JWT + bcrypt**: Hashed passwords and secure session handling.
- **Masked Audit Logs**: Securely stores actions (Login, Upload, Grant, Revoke, Download) with anonymized IP addresses to comply with privacy regulations.
- **Live Notifications Bell**: In-app notifications with types (`UPLOAD`, `ACCESS_GRANTED`, etc.) and unread trackers.

---

## 🛠️ Technology Stack
- **Frontend**: React.js (Vite), Vanilla CSS, Ethers.js (v6)
- **Backend**: Node.js, Express.js, Mongoose (MongoDB)
- **Blockchain**: Solidity (v0.8.20), Hardhat development suite
- **Wallet Integration**: MetaMask
- **File Storage**: Local IPFS Simulator (with Pinata cloud storage option)
- **Authentication**: JWT, bcryptjs, Multer file parsing

---

## 🏗️ Architecture Diagram
```mermaid
graph TD
    User([User / MetaMask]) -->|1. Authenticate / JWT| Backend[Express Backend API]
    User -->|2. Sign Transactions / Consent| EVM[Ethereum Local Node / Hardhat]
    Backend -->|Store User Profiles & Audits| DB[(MongoDB)]
    
    subgraph "Medical Record Upload Workflow"
        Client[React Client] -->|A. Send File| Backend
        Backend -->|B. Save File & Get Hash| IPFS[IPFS / Local Simulator]
        Backend -->|C. Return CID & SHA256| Client
        Client -->|D. addRecord Tx| EVM
    end

    subgraph "Medical Record Download Workflow"
        Client2[React Client] -->|X. Read Record Metadata| EVM
        Client2 -->|Y. Request File stream| Backend
        Backend -->|Z. Verify Consent on Chain| EVM
        Backend -->|File stream if OK| Client2
        Client2 -->|Integrity Check: Hash file == Chain hash| Client2
    end
```

---

## 📂 Folder Structure
```
Blockchain-Health-Record-System/
├── blockchain/         # Solidity smart contract, Hardhat configs, tests, deploys
├── backend/            # Express, Mongoose schemas, controllers, middlewares
├── frontend/           # React component assets, contexts, dashboards, page layouts
├── README.md           # Repository documentation
├── LICENSE             # Project license
└── .env.example        # Environment variable outline
```

---

## ⚙️ Installation & Local Setup

### Prerequisites
- Node.js (v18+)
- MongoDB Community Edition (running locally)
- MetaMask Extension installed in your browser

### Step 1: Clone the repository and install dependencies
```bash
# Clone
git clone https://github.com/your-username/Blockchain-Health-Record-System.git
cd Blockchain-Health-Record-System

# Install Blockchain packages
cd blockchain && npm install

# Install Backend packages
cd ../backend && npm install

# Install Frontend packages
cd ../frontend && npm install
```

### Step 2: Set up environment variables
Create a `.env` file in the `backend/` folder (or copy `.env.example`):
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/blockchain_health_records
JWT_SECRET=your_jwt_secret_key
HARDHAT_PROVIDER_URL=http://127.0.0.1:8545
CONTRACT_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
```

### Step 3: Run local Hardhat node & Deploy Contract
In a separate terminal:
```bash
cd blockchain
# Start Ethereum emulator
npx hardhat node
```
This launches a local testnet on `http://127.0.0.1:8545` and prints 20 mock accounts with private keys.

In another terminal, deploy the smart contract:
```bash
cd blockchain
# Compile and Deploy
npx hardhat run scripts/deploy.js --network localhost
```
This automatically updates `frontend/src/contractAddress.json`. Copy the printed contract address and set it as `CONTRACT_ADDRESS` in your backend `.env` file.

### Step 4: Import Hardhat Account into MetaMask
1. Open MetaMask, select **Settings > Networks > Add Network**.
2. Input:
   - **Network Name**: Hardhat Local
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337`
   - **Currency Symbol**: `ETH`
3. Click Save, then switch to the Hardhat network.
4. Select **Import Account** and paste the Private Key of **Account #1** (or any account printed in the Hardhat console log).

### Step 5: Start the applications
Start the Backend:
```bash
cd backend
npm run dev
```

Start the Frontend:
```bash
cd frontend
npm run dev
```
Open `http://localhost:3000` in your browser.

---

## 👩‍💻 Demo Logins
When the database starts for the first time, a default Administrator account is automatically seeded:
- **Admin Email**: `admin@healthledger.com`
- **Admin Password**: `adminpassword123`

---

## 🌐 Production Deployment Guidance
1. **Frontend**: Deploy on **Vercel** or Netlify. Add environment variables pointing to the live API URL.
2. **Backend**: Host on **Render**, Railway, or AWS.
3. **Database**: Use **MongoDB Atlas** Free Tier.
4. **Smart Contract**: Deploy to **Ethereum Sepolia Testnet** using Alchemy or Infura RPC nodes. Update the contract address in your production configurations.
5. **IPFS**: Set up **Pinata API Keys** in your backend `.env` variables to transition from the offline local mock folder to public distributed pinning.

---

## 📜 License
Licensed under the [MIT License](file:///c:/Users/nilan/Desktop/Blockchain-Health-Record-System/LICENSE).
