const API_URL = ""; // Empty string represents proxy mapping set up in vite.config.js

/**
 * Custom wrapper around native fetch API to simplify HTTP queries and
 * automatically inject user JWT authorization headers.
 */
const request = async (endpoint, options = {}) => {
  const token = localStorage.getItem("bhrs_token");
  
  const headers = {
    ...options.headers,
  };

  // If body is not FormData, set Content-Type to JSON
  if (options.body && !(options.body instanceof FormData)) {
    headers["Content-Type"] = "application/json";
    if (typeof options.body === "object") {
      options.body = JSON.stringify(options.body);
    }
  }

  // Inject JWT Token
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const config = {
    ...options,
    headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, config);

  // If response is a file download, return blob directly
  const contentType = response.headers.get("content-type");
  if (contentType && (contentType.includes("application/pdf") || contentType.includes("image/"))) {
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(errorText || "File retrieval failed");
    }
    return response.blob();
  }

  let data;
  try {
    data = await response.json();
  } catch (err) {
    data = null;
  }

  if (response.ok) {
    return data;
  } else {
    const errorMessage = data && data.message ? data.message : "Request failed";
    throw new Error(errorMessage);
  }
};

export const api = {
  get: (endpoint, options = {}) => request(endpoint, { ...options, method: "GET" }),
  post: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "POST", body }),
  put: (endpoint, body, options = {}) => request(endpoint, { ...options, method: "PUT", body }),
  delete: (endpoint, options = {}) => request(endpoint, { ...options, method: "DELETE" }),
};
