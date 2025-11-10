// components/Search/Search.jsx
"use client";
import React, { useEffect, useState, useRef } from "react";
import styles from "./Search.module.css";
import { useAuth } from "@/context/AuthContext";
import { useSearchParams } from "next/navigation";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export default function Search({ onSelectUser, results, setResults, query, setQuery }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const debounceRef = useRef(null);
  const searchParams = useSearchParams();

  // If a ?q=... param exists when this component mounts, seed the query input.
  // Only set it if the current input is empty to avoid overwriting user typing.
  useEffect(() => {
    const q = searchParams?.get("q");
    if (q && (!query || query.length === 0)) {
      setQuery(q);
      // open results — the existing effect watching `query` will call doSearch
      setIsOpen(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams?.toString()]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query || query.length < 1) {
      setIsOpen(false);
      debounceRef.current = setTimeout(() => {
        fetchRecent();
      }, 250);
      return;
    }
    setIsOpen(true);
    debounceRef.current = setTimeout(() => {
      doSearch(query);
    }, 300);
    return () => clearTimeout(debounceRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const fetchRecent = async () => {
    setLoading(true);
    const ok = await refreshAccessToken();
    if (!ok) { setLoading(false); return; }
    try {
      const url = `${API_BASE}/api/dating/users?recent=true&limit=6`;
      const res = await fetchWithAuth(url, { method: "GET" });
      if (!res.ok) return;
      const data = await res.json();
      setResults(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const doSearch = async (term) => {
    setLoading(true);
    const ok = await refreshAccessToken();
    if (!ok) { setLoading(false); return; }
    try {
      const q = encodeURIComponent(term);
      const url = `${API_BASE}/api/dating/users?search=${q}&limit=20`;
      const res = await fetchWithAuth(url, { method: "GET" });
      if (!res.ok) return;
      const data = await res.json();
      setResults(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleSelectUser = (user) => {
    onSelectUser(user);
    setIsOpen(false);
    setQuery("");
  };

  return (
    <div className={styles.searchWrap}>
      <div className={styles.searchBox}>
        <span className={styles.searchIcon}>🔍</span>
        <input
          placeholder="Search by username or phone..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          className={styles.input}
        />
        {query && (
          <button 
            className={styles.clearButton}
            onClick={() => {
              setQuery("");
              setIsOpen(false);
            }}
          >
            ✕
          </button>
        )}
      </div>
      
      {isOpen && (
        <div className={styles.results}>
          <div className={styles.resultsHeader}>
            <span>Search Results</span>
            <button 
              className={styles.closeResults}
              onClick={() => setIsOpen(false)}
            >
              ✕
            </button>
          </div>
          
          {loading && (
            <div className={styles.loading}>
              <div className={styles.spinner}></div>
              <span>Searching users...</span>
            </div>
          )}
          
          {!loading && results.length === 0 && (
            <div className={styles.noResults}>
              <span className={styles.noResultsIcon}>👤</span>
              <span>No users found</span>
            </div>
          )}
          
          {!loading && results.map((r) => (
            <div
              key={r.id}
              className={styles.resultRow}
              onClick={() => handleSelectUser(r)}
            >
              <img
                src={r.profile_image_url ? `https://app.fyndr.live/uploads/${r.profile_image_url}` : "/s.png"}
                alt={r.username}
                className={styles.avatar}
              />
              <div className={styles.userInfo}>
                <div className={styles.username}>
                  {r.username || "(no username)"}
                  {r.has_serious_badge && <span className={styles.badge}>⭐</span>}
                </div>
                <div className={styles.phone}>{r.phone_number}</div>
                <div className={styles.gender}>{r.gender} • {r.age || 'N/A'} yrs</div>
              </div>
              <span className={styles.selectIcon}>→</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
