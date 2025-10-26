// Add.jsx
"use client";
import React, { useState, useCallback } from "react";
import List from "./Add/List";
import New from "./Add/New";
import Success from "./Add/Success";
import Error from "./Add/Error";
import styles from "@/css/dashboard/superadmin/Add.module.css";

export default function Add({ isSidebarCollapsed }) {
  const [notice, setNotice] = useState(null);
  const [refreshSignal, setRefreshSignal] = useState(0);

  const showSuccess = useCallback((msg) => {
    setNotice({ type: "success", message: msg });
    setTimeout(() => setNotice(null), 3500);
  }, []);

  const showError = useCallback((msg) => {
    setNotice({ type: "error", message: msg });
    setTimeout(() => setNotice(null), 4500);
  }, []);

  const handleUserCreated = useCallback(() => {
    setRefreshSignal(prev => prev + 1);
  }, []);

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      {/* Premium Hero Section */}
      <div className={styles.heroSection}>
        <div className={styles.heroContent}>
          <div className={styles.heroIconWrapper}>
            <div className={styles.heroIcon}>👥</div>
            <div className={styles.iconGlow}></div>
          </div>
          <div className={styles.heroText}>
            <h1 className={styles.header}>
              User Management
              <span className={styles.sparkle}> ✨</span>
            </h1>
            <p className={styles.subheader}>
              Create and manage user accounts with precision and control across your organization
            </p>
          </div>
        </div>
        
        <div className={styles.heroStats}>
          <div className={styles.stat}>
            <div className={styles.statIcon}>👤</div>
            <div className={styles.statNumber}>Create</div>
            <div className={styles.statLabel}>New Users</div>
            <div className={styles.statHoverEffect}></div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statIcon}>📊</div>
            <div className={styles.statNumber}>Manage</div>
            <div className={styles.statLabel}>All Users</div>
            <div className={styles.statHoverEffect}></div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statIcon}>🛡️</div>
            <div className={styles.statNumber}>Secure</div>
            <div className={styles.statLabel}>Admin Control</div>
            <div className={styles.statHoverEffect}></div>
          </div>
        </div>
      </div>

      {/* Premium Grid Layout */}
      <div className={styles.grid}>
        <div className={styles.col}>
          <div className={styles.cardHeader}>
            <div className={styles.cardIconWrapper}>
              <span className={styles.cardIcon}>➕</span>
            </div>
            <div>
              <h3>Create New User</h3>
              <p>Add new team members to the system</p>
            </div>
          </div>
          <New onSuccess={showSuccess} onError={showError} onCreated={handleUserCreated} />
        </div>
        
        <div className={styles.col}>
          <div className={styles.cardHeader}>
            <div className={styles.cardIconWrapper}>
              <span className={styles.cardIcon}>📋</span>
            </div>
            <div>
              <h3>User Directory</h3>
              <p>Manage existing users and permissions</p>
            </div>
          </div>
          <List onSuccess={showSuccess} onError={showError} refreshSignal={refreshSignal} />
        </div>
      </div>

      {notice?.type === "success" && <Success message={notice.message} />}
      {notice?.type === "error" && <Error message={notice.message} />}
    </div>
  );
}