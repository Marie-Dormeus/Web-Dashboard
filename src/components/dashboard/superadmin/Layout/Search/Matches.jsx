// components/Search/Matches.jsx
import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import styles from "./Matches.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export default function Matches({ userId }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [matches, setMatches] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!userId) { setMatches(null); return; }
    let mounted = true;
    const load = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) return;
      try {
        const url = `${API_BASE}/api/dating/users/${userId}/matches`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setMatches(data || []);
      } catch (e) { console.error(e); }
      finally { if (mounted) setLoading(false); }
    };
    load();
    return () => { mounted = false; };
  }, [userId, refreshAccessToken, fetchWithAuth]);

  if (!userId) {
    return (
      <div className={styles.placeholder}>
        <span className={styles.placeholderIcon}>💑</span>
        <h4>Match History</h4>
        <p>Select a user to view their match history</p>
      </div>
    );
  }

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <span className={styles.icon}>💑</span>
          <div>
            <h3 className={styles.title}>Match History</h3>
            <p className={styles.subtitle}>
              {matches ? `${matches.length} matches` : 'Loading...'}
            </p>
          </div>
        </div>
        <div className={styles.actions}>
          <button className={styles.actionBtn}>
            <span>🔄</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.loadingSpinner}></div>
          <span>Loading matches...</span>
        </div>
      ) : !matches || matches.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>💔</span>
          <h4>No Matches Yet</h4>
          <p>This user hasn't made any matches</p>
        </div>
      ) : (
        <div className={styles.matchesList}>
          {matches.map((m, index) => (
            <div key={m.match_id || index} className={styles.matchItem}>
              <img 
                src={m.target_profile_image_url ? `https://app.fyndr.live/uploads/${m.target_profile_image_url}` : '/s.png'} 
                alt={m.target_username} 
                className={styles.avatar}
              />
              
              <div className={styles.matchInfo}>
                <div className={styles.matchMain}>
                  <div className={styles.username}>{m.target_username || 'Unknown User'}</div>
                  <div className={styles.matchDate}>
                    {m.created_at ? new Date(m.created_at).toLocaleDateString() : 'Recent'}
                  </div>
                </div>
                
                <div className={styles.matchMeta}>
                  <div className={styles.phone}>{m.target_phone}</div>
                  <div className={styles.matchStatus}>
                    <span className={styles.statusDot}></span>
                    {m.status || 'Unknown'}
                  </div>
                </div>
              </div>
              
              <div className={styles.matchActions}>
                <button className={styles.actionButton}>
                  <span>👁️</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
