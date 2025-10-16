// Add.jsx
"use client";
import React, { useState, useCallback } from "react";
import List from "./Add/List";
import New from "./Add/New";
import Success from "./Add/Success";
import Error from "./Add/Error";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUsers, faUserCircle, faShieldAlt, faUserPlus, faList } from '@fortawesome/free-solid-svg-icons';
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
      {/* Enhanced Hero Section */}
      <div className={styles.heroSection}>
        <div className={styles.heroBackground}></div>
        <div className={styles.heroContent}>
          <div className={styles.heroIcon}>
            <FontAwesomeIcon icon={faUsers} />
          </div>
          <div className={styles.heroText}>
            <h1 className={styles.header}>User Management</h1>
            <p className={styles.subheader}>
              Create and manage user accounts with different roles and permissions
            </p>
          </div>
        </div>
        
        <div className={styles.heroStats}>
          <div className={styles.stat}>
            <div className={styles.statIcon}>
              <FontAwesomeIcon icon={faUserPlus} />
            </div>
            <div className={styles.statNumber}>Create</div>
            <div className={styles.statLabel}>New Users</div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statIcon}>
              <FontAwesomeIcon icon={faList} />
            </div>
            <div className={styles.statNumber}>Manage</div>
            <div className={styles.statLabel}>All Users</div>
          </div>
          <div className={styles.stat}>
            <div className={styles.statIcon}>
              <FontAwesomeIcon icon={faShieldAlt} />
            </div>
            <div className={styles.statNumber}>Secure</div>
            <div className={styles.statLabel}>Admin Control</div>
          </div>
        </div>
      </div>

      {/* Enhanced Grid Layout */}
      <div className={styles.grid}>
        <div className={styles.col}>
          <div className={styles.cardHeader}>
            <FontAwesomeIcon icon={faUserPlus} className={styles.cardIcon} />
            <h3>Create User</h3>
          </div>
          <New onSuccess={showSuccess} onError={showError} onCreated={handleUserCreated} />
        </div>
        
        <div className={styles.col}>
          <div className={styles.cardHeader}>
            <FontAwesomeIcon icon={faList} className={styles.cardIcon} />
            <h3>User List</h3>
          </div>
          <List onSuccess={showSuccess} onError={showError} refreshSignal={refreshSignal} />
        </div>
      </div>

      {notice?.type === "success" && <Success message={notice.message} />}
      {notice?.type === "error" && <Error message={notice.message} />}
    </div>
  );
}