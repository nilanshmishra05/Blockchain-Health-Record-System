/**
 * Computes SHA-256 hash of a file Blob using browser-native Web Crypto API.
 * @param {Blob} blob 
 * @returns {Promise<string>} Hex representation of SHA-256 hash
 */
export const calculateSHA256 = async (blob) => {
  const arrayBuffer = await blob.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", arrayBuffer);
  
  // Convert buffer to byte array
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  
  // Convert bytes to hex string
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
  return hashHex;
};
