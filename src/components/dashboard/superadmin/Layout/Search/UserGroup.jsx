// components/Search/UserGroup.jsx
"use client";
import React, { useEffect, useState, useMemo } from "react";
import styles from "./UserGroup.module.css";
import { useAuth } from "@/context/AuthContext";

import Heading from "./Heading";
import Search from "./Search";
import Picture from "./Picture";
import Info from "./Info";
import Gallery from "./Gallery";
import Stats from "./Stats";
import Details from "./Details";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export default function UserGroup() {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [query, setQuery] = useState("");

  // load most recent user by default
  useEffect(() => {
    let mounted = true;
    const loadMostRecent = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) { setLoading(false); return; }

      try {
        const url = `${API_BASE}/api/dating/users?recent=true&limit=1`;
        const res = await fetchWithAuth(url, { method: 'GET' });
        if (!res.ok) { setLoading(false); return; }
        const data = await res.json();
        if (!mounted) return;
        if (Array.isArray(data) && data.length > 0) {
          setSelectedUser(data[0]);
        } else {
          setSelectedUser(null);
        }
      } catch (e) {
        console.error("Failed to load most recent user", e);
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadMostRecent();
    return () => { mounted = false; };
  }, [refreshAccessToken, fetchWithAuth]);

  // search result caching + debounce handled inside Search.jsx; but we keep a quick hook to update
  const handleSelectUser = (user) => {
    setSelectedUser(user);
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <Heading />
        <Search
          onSelectUser={handleSelectUser}
          results={searchResults}
          setResults={setSearchResults}
          query={query}
          setQuery={setQuery}
        />
      </div>

      {loading && (
        <div className={styles.loadingOverlay}>
          <div className={styles.loadingSpinner}></div>
          <p>Loading user data...</p>
        </div>
      )}

      <div className={styles.topArea}>
        <div className={styles.leftColumn}>
          <Picture user={selectedUser} />
          <Info user={selectedUser} />
        </div>

        <div className={styles.rightColumn}>
          <Stats userId={selectedUser?.id} />
          <Gallery userId={selectedUser?.id} />
        </div>
      </div>

      <div className={styles.detailsArea}>
        <Details user={selectedUser} />
      </div>
    </div>
  );
}