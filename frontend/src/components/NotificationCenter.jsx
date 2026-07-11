import React, { useState, useEffect, useRef } from "react";
import { api } from "../api/client";
import { 
  Bell, 
  UploadCloud, 
  ShieldAlert, 
  ShieldCheck, 
  Download, 
  LogIn, 
  CheckCheck, 
  AlertCircle 
} from "lucide-react";

const NotificationCenter = () => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      const data = await api.get("/api/notifications");
      setNotifications(data || []);
    } catch (err) {
      console.error("Failed to load notifications:", err.message);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Set up polling interval to fetch notifications every 10 seconds for real-time feel
    const interval = setInterval(fetchNotifications, 10000);

    // Event listener for click outside to close dropdown
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      clearInterval(interval);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/api/notifications/${id}/read`);
      setNotifications(prev =>
        prev.map(n => (n._id === id ? { ...n, isRead: true } : n))
      );
    } catch (err) {
      console.error("Error reading notification:", err.message);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put("/api/notifications/read-all");
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error("Error reading notifications:", err.message);
    }
  };

  const getIcon = (type) => {
    const style = { width: "16px", height: "16px" };
    switch (type) {
      case "UPLOAD":
        return <UploadCloud style={{ ...style, color: "#00ff87" }} />;
      case "ACCESS_GRANTED":
        return <ShieldCheck style={{ ...style, color: "#00f2fe" }} />;
      case "ACCESS_REVOKED":
        return <ShieldAlert style={{ ...style, color: "#ff0844" }} />;
      case "DOWNLOAD":
        return <Download style={{ ...style, color: "#00f2fe" }} />;
      case "LOGIN":
        return <LogIn style={{ ...style, color: "#9ca3af" }} />;
      case "WARNING":
        return <AlertCircle style={{ ...style, color: "#f6d365" }} />;
      default:
        return <Bell style={style} />;
    }
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <div onClick={() => setIsOpen(!isOpen)} style={{ display: "flex", alignItems: "center" }}>
        <Bell style={{ width: "22px", height: "22px", color: "var(--text-muted)", hover: { color: "white" } }} />
        {unreadCount > 0 && (
          <span className="unread-badge">{unreadCount}</span>
        )}
      </div>

      {isOpen && (
        <div className="notifications-dropdown glass-panel" style={{ display: "block" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", borderBottom: "1px solid var(--border-color)", paddingBottom: "0.5rem" }}>
            <span style={{ fontWeight: "700", fontSize: "0.95rem" }}>Notifications</span>
            {unreadCount > 0 && (
              <button 
                onClick={handleMarkAllAsRead} 
                style={{ 
                  background: "transparent", 
                  border: "none", 
                  color: "var(--color-primary)", 
                  fontSize: "0.75rem", 
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.25rem" 
                }}
              >
                <CheckCheck style={{ width: "12px", height: "12px" }} /> Mark all read
              </button>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
            {notifications.length === 0 ? (
              <div style={{ padding: "1.5rem 0", textAlign: "center", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                No notifications yet.
              </div>
            ) : (
              notifications.map((n) => (
                <div 
                  key={n._id} 
                  className={`notification-item ${n.isRead ? "" : "unread"}`}
                  onClick={() => !n.isRead && handleMarkAsRead(n._id)}
                  style={{ cursor: n.isRead ? "default" : "pointer" }}
                >
                  <div style={{ marginTop: "2px" }}>{getIcon(n.type)}</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                    <p style={{ margin: 0, color: n.isRead ? "var(--text-muted)" : "var(--text-main)" }}>
                      {n.message}
                    </p>
                    <span style={{ fontSize: "0.65rem", color: "rgba(156,163,175,0.7)" }}>
                      {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
