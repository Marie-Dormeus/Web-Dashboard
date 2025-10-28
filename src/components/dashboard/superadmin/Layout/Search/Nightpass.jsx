// components/Search/Nightpass.jsx
import React from "react";
import styles from "./Nightpass.module.css";

export default function Nightpass({ user }) {
  const active = !!user?.has_night_pass;
  
  return (
    <div className={`${styles.card} ${active ? styles.active : styles.inactive}`}>
      <div className={styles.cardHeader}>
        <span className={styles.icon}>🌙</span>
        <h4 className={styles.title}>Nightpass</h4>
      </div>
      
      <div className={styles.statusContainer}>
        <div className={`${styles.status} ${active ? styles.statusActive : styles.statusInactive}`}>
          {active ? "Active" : "Inactive"}
        </div>
        <div className={styles.statusIndicator} data-active={active}></div>
      </div>
      
      {active && user.night_pass_expires_at && (
        <div className={styles.expiry}>
          <span className={styles.expiryIcon}>🕒</span>
          <span className={styles.expiryText}>
            Expires: {new Date(user.night_pass_expires_at).toLocaleDateString()}
          </span>
        </div>
      )}
      
      <div className={styles.footer}>
        <button className={styles.actionButton}>
          {active ? "Manage" : "False"}
        </button>
      </div>
    </div>
  );
}