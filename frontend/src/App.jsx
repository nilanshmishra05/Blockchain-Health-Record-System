import React, { useState, useEffect } from "react";
import { AuthProvider } from "./context/AuthContext";
import { Web3Provider } from "./context/Web3Context";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";

function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    // Listen for custom navigation changes and standard popstate back/forward
    window.addEventListener("popstate", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
    };
  }, []);

  const navigate = (path) => {
    window.history.pushState({}, "", path);
    setCurrentPath(path);
  };

  const renderRoute = () => {
    switch (currentPath) {
      case "/login":
        return <Login />;
      case "/register":
        return <Register />;
      default:
        return <Home />;
    }
  };

  return (
    <AuthProvider>
      <Web3Provider>
        {renderRoute()}
      </Web3Provider>
    </AuthProvider>
  );
}

export default App;
