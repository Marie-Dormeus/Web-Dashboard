// components/Search/Details.jsx
import React from "react";
import styles from "./Details.module.css";
import Nightpass from "./Nightpass";
import Badge from "./Badge";
import Transactions from "./Transactions";
import Matches from "./Matches";
import Wallet from "./Wallet"; // << ADDED

export default function Details({ user }) {
  if (!user) {
    return (
      <div className={styles.placeholder}>
        <span className={styles.placeholderIcon}>📋</span>
        <h3>Additional Details</h3>
        <p>Select a user to view their badges, transactions, and matches</p>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Account Features</h3>
        <div className={styles.featuresGrid}>
          <Nightpass user={user} />
          <Badge user={user} />
        </div>
      </div>

      <div className={styles.section}>
        <h3 className={styles.sectionTitle}>Activity & History</h3>
        <div className={styles.activityGrid}>
          <Transactions userId={user.id} />
          <Wallet userId={user.id} />      {/* << NEW: wallet below Transactions */}
          <Matches userId={user.id} />
        </div>
      </div>
    </div>
  );
}
