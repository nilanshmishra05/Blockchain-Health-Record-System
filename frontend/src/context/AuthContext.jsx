import React, { createContext, useState, useEffect } from "react";
import { api } from "../api/client";

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore session on mount
  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem("bhrs_token");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const userData = await api.get("/api/auth/me");
        setUser(userData);
      } catch (err) {
        console.error("Session verification failed, logging out:", err.message);
        localStorage.removeItem("bhrs_token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    checkUser();
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    try {
      const data = await api.post("/api/auth/login", { email, password });
      localStorage.setItem("bhrs_token", data.token);
      setUser(data);
      return data;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const register = async (userData) => {
    setLoading(true);
    try {
      const data = await api.post("/api/auth/register", userData);
      localStorage.setItem("bhrs_token", data.token);
      setUser(data);
      return data;
    } catch (err) {
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    localStorage.removeItem("bhrs_token");
    setUser(null);
  };

  const updateProfile = async (profileData) => {
    try {
      const updatedUser = await api.put("/api/doctors/profile", profileData);
      setUser(prev => ({
        ...prev,
        ...updatedUser
      }));
      return updatedUser;
    } catch (err) {
      throw err;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
