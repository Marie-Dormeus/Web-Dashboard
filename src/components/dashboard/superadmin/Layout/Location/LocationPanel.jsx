// Updated LocationPanel.js
"use client";
import React from "react";
import styles from "@/css/dashboard/locations/LocationPanel.module.css";

export default function LocationPanel({ topRegions = [], loading, totalUsers = 0 }) {
  const getRankIcon = (rank) => {
    switch(rank) {
      case 0: return "🥇";
      case 1: return "🥈";
      case 2: return "🥉";
      default: return "🏆";
    }
  };

  return (
    <div className={styles.panel}>
      <div className={styles.panelHeader}>
        <div className={styles.panelIcon}>📊</div>
        <div>
          <h3 className={styles.title}>Top Regions</h3>
          <p className={styles.subtitle}>Most active user locations</p>
        </div>
      </div>
      
      <div className={styles.totalStats}>
        <div className={styles.totalIcon}>👥</div>
        <div className={styles.totalText}>
          Tracking <span className={styles.totalNumber}>{totalUsers}</span> users across regions
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>Loading regional data...</div>
      ) : (
        <div className={styles.regions}>
          {topRegions.length === 0 ? (
            <div className={styles.empty}>
              No regional data available
              <span style={{ fontSize: "13px" }}>User locations will appear here</span>
            </div>
          ) : (
            topRegions.map((r, idx) => (
              <div key={idx} className={`${styles.regionCard} ${styles[`rank${idx + 1}`]}`}>
                <div className={styles.rank}>
                  <span className={styles.rankIcon}>
                    {getRankIcon(idx)}
                  </span>
                </div>
                <div className={styles.body}>
                  <div className={styles.name}>{r.name || "Unknown Region"}</div>
                  <div className={styles.count}>
                    {r.count} user{r.count !== 1 ? 's' : ''}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
      
      {!loading && topRegions.length > 0 && (
        <div style={{ 
          marginTop: "16px", 
          padding: "12px", 
          background: "#f1f5f9", 
          borderRadius: "8px", 
          fontSize: "13px", 
          color: "#64748b",
          textAlign: "center"
        }}>
          <span style={{ marginRight: "6px" }}>💡</span>
          Regions calculated from user locations
        </div>
      )}
    </div>
  );
}