// components/Search/Badge.jsx
import React from "react";
import styles from "./Badge.module.css";

export default function Badge({ user }) {
  const active = !!user?.has_serious_badge;
  
  return (
    <div className={`${styles.card} ${active ? styles.active : styles.inactive}`}>
      <div className={styles.cardHeader}>
        <span className={styles.icon}>⭐</span>
        <h4 className={styles.title}>Serious Badge</h4>
      </div>
      
      <div className={styles.badgeContainer}>
        <div className={`${styles.badge} ${active ? styles.badgeActive : styles.badgeInactive}`}>
          {active ? "⭐" : "⭐"}
        </div>
        <div className={styles.statusContainer}>
          <div className={`${styles.status} ${active ? styles.statusActive : styles.statusInactive}`}>
            {active ? "Verified" : "Inactive"}
          </div>
          <div className={styles.statusDescription}>
            {active ? "This user is serious about dating" : "No badge"}
          </div>
        </div>
      </div>
      
      {active && user.serious_badge_expires_at && (
        <div className={styles.expiry}>
          <span className={styles.expiryIcon}>🕒</span>
          <span className={styles.expiryText}>
            Expires: {new Date(user.serious_badge_expires_at).toLocaleDateString()}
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