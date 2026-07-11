import React, { createContext, useState, useEffect } from "react";
import { ethers } from "ethers";
import MedicalRecordsArtifact from "../artifacts/contracts/MedicalRecords.sol/MedicalRecords.json";

import contractAddrJson from "../contractAddress.json";
const CONTRACT_ADDRESS = contractAddrJson.address;

export const Web3Context = createContext();

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState("");
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [contract, setContract] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const getContractInstance = (signerOrProvider) => {
    if (!CONTRACT_ADDRESS) {
      console.error("No deployed contract address found.");
      return null;
    }
    return new ethers.Contract(
      CONTRACT_ADDRESS,
      MedicalRecordsArtifact.abi,
      signerOrProvider
    );
  };

  // Connect MetaMask Wallet
  const connectWallet = async () => {
    if (!window.ethereum) {
      setError("MetaMask is not installed. Please install MetaMask to use blockchain features.");
      return null;
    }

    setLoading(true);
    setError("");
    try {
      // Request accounts
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });
      
      const userAddress = accounts[0];
      setAccount(userAddress);

      // Create provider & signer
      const tempProvider = new ethers.BrowserProvider(window.ethereum);
      const tempSigner = await tempProvider.getSigner();
      
      setProvider(tempProvider);
      setSigner(tempSigner);

      const tempContract = getContractInstance(tempSigner);
      setContract(tempContract);

      setLoading(false);
      return userAddress;
    } catch (err) {
      console.error("Wallet connection error:", err);
      setError(err.message || "Failed to connect wallet.");
      setLoading(false);
      return null;
    }
  };

  // Check if wallet is already connected
  const checkWalletConnected = async () => {
    if (!window.ethereum) return;

    try {
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      if (accounts.length > 0) {
        const userAddress = accounts[0];
        setAccount(userAddress);

        const tempProvider = new ethers.BrowserProvider(window.ethereum);
        const tempSigner = await tempProvider.getSigner();
        
        setProvider(tempProvider);
        setSigner(tempSigner);

        const tempContract = getContractInstance(tempSigner);
        setContract(tempContract);
      }
    } catch (err) {
      console.error("Error checking wallet connection:", err);
    }
  };

  useEffect(() => {
    checkWalletConnected();

    // Listen for account changes
    if (window.ethereum) {
      window.ethereum.on("accountsChanged", (accounts) => {
        if (accounts.length > 0) {
          setAccount(accounts[0]);
          connectWallet(); // re-initialize signer and contract
        } else {
          setAccount("");
          setSigner(null);
          setContract(null);
        }
      });

      window.ethereum.on("chainChanged", () => {
        window.location.reload();
      });
    }
  }, []);

  // Blockchain helper: Register file hash metadata on Solidity contract
  const addRecordOnChain = async (patientAddress, ipfsCid, sha256Hash, fileName, fileType) => {
    if (!contract) throw new Error("Contract not loaded. Please connect wallet.");
    
    try {
      const tx = await contract.addRecord(
        patientAddress,
        ipfsCid,
        sha256Hash,
        fileName,
        fileType
      );
      
      // Wait for 1 block confirmation
      const receipt = await tx.wait();
      return receipt;
    } catch (err) {
      console.error("Blockchain upload failed:", err);
      throw err;
    }
  };

  // Blockchain helper: Grant doctor access
  const grantAccessOnChain = async (doctorAddress) => {
    if (!contract) throw new Error("Contract not loaded. Connect wallet.");
    try {
      const tx = await contract.grantAccess(doctorAddress);
      const receipt = await tx.wait();
      return receipt;
    } catch (err) {
      console.error("Blockchain grantAccess failed:", err);
      throw err;
    }
  };

  // Blockchain helper: Revoke doctor access
  const revokeAccessOnChain = async (doctorAddress) => {
    if (!contract) throw new Error("Contract not loaded. Connect wallet.");
    try {
      const tx = await contract.revokeAccess(doctorAddress);
      const receipt = await tx.wait();
      return receipt;
    } catch (err) {
      console.error("Blockchain revokeAccess failed:", err);
      throw err;
    }
  };

  // Blockchain helper: check current access state
  const hasAccessOnChain = async (patientAddress, doctorAddress) => {
    if (!contract) return false;
    try {
      return await contract.hasAccess(patientAddress, doctorAddress);
    } catch (err) {
      console.error("Blockchain hasAccess check failed:", err);
      return false;
    }
  };

  return (
    <Web3Context.Provider
      value={{
        account,
        contract,
        loading,
        error,
        connectWallet,
        addRecordOnChain,
        grantAccessOnChain,
        revokeAccessOnChain,
        hasAccessOnChain,
        contractAddress: CONTRACT_ADDRESS,
      }}
    >
      {children}
    </Web3Context.Provider>
  );
};
