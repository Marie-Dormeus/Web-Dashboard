// Updated MainLocations.js
"use client";
import React, { useEffect, useState } from "react";
import MapView from "./Map";
import SearchBox from "./SearchBox";
import styles from "@/css/dashboard/locations/MainLocations.module.css";
import { useAuth } from "@/context/AuthContext";

export default function MainLocations({ isSidebarCollapsed }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [query, setQuery] = useState("");

  const apiBase = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

  useEffect(() => {
    let mounted = true;

    const loadUsers = async () => {
      setUsersLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) { setUsersLoading(false); return; }
      try {
        const res = await fetchWithAuth(`${apiBase}/api/locations`, { method: "GET" });
        if (!mounted) return;
        if (!res.ok) {
          console.error("Failed to fetch users:", res.status);
          setUsers([]);
        } else {
          const json = await res.json();
          setUsers(json.users || []);
        }
      } catch (e) {
        console.error("Error loading users:", e);
        setUsers([]);
      } finally {
        if (mounted) setUsersLoading(false);
      }
    };

    loadUsers();
    return () => { mounted = false; };
  }, [refreshAccessToken, fetchWithAuth]);

  const handleSearch = async (q) => {
    setQuery(q);
    if (!q || q.trim() === "") {
      const ok = await refreshAccessToken();
      if (!ok) return;
      try {
        const res = await fetchWithAuth(`${apiBase}/api/locations`, { method: "GET" });
        if (res.ok) {
          const json = await res.json();
          setUsers(json.users || []);
        }
      } catch (e) {
        console.error("Search reload failed:", e);
      }
      return;
    }

    const ok = await refreshAccessToken();
    if (!ok) return;
    try {
      const res = await fetchWithAuth(`${apiBase}/api/locations/search?q=${encodeURIComponent(q)}`, { method: "GET" });
      if (res.ok) {
        const json = await res.json();
        setUsers(json.users || []);
      } else {
        setUsers([]);
      }
    } catch (e) {
      console.error("Search request failed:", e);
      setUsers([]);
    }
  };

  const onlineUsers = users.filter(u => u.is_online).length;

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.sidebarCollapsed : ""}`}>
      <div className={styles.headerRow}>
        <div className={styles.headerLeft}>
          <div className={styles.greeting}>
            <h1 className={styles.title}>📍 User Locations</h1>
            <p className={styles.subtitle}>Explore user activity across the map</p>
          </div>
          <div className={styles.stats}>
            <div className={styles.statItem}>
              <span className={styles.statIcon}>👥</span>
              <div>
                <span className={styles.statNumber}>{users.length}</span>
                <span className={styles.statLabel}>Total Users</span>
              </div>
            </div>
            <div className={styles.statItem}>
              <span className={styles.statIcon}>🟢</span>
              <div>
                <span className={styles.statNumber}>{onlineUsers}</span>
                <span className={styles.statLabel}>Online Now</span>
              </div>
            </div>
          </div>
        </div>
        <SearchBox onSearch={handleSearch} />
      </div>

      <div className={styles.mapContainer}>
        <div className={styles.mapHeader}>
          <span className={styles.mapIcon}>🗺️</span>
          <h2 className={styles.mapTitle}>Interactive Map</h2>
          <span className={styles.mapInfo}>Click markers for details</span>
        </div>
        <div className={styles.mapWrapper}>
          <MapView users={users} />
        </div>
        <div className={styles.mapFooter}>
          <span className={styles.footerIcon}>💡</span>
          <span className={styles.footerText}>
            Showing {users.length} user{users.length !== 1 ? 's' : ''} on map • 
            <span style={{color: '#22c55e', marginLeft: '8px'}}>🟢 {onlineUsers} online</span> • 
            <span style={{color: '#64748b', marginLeft: '8px'}}>⚪ {users.length - onlineUsers} offline</span>
          </span>
        </div>
      </div>
    </div>
  );
}