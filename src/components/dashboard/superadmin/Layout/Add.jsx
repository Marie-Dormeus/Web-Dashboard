// Add.jsx - Enhanced Design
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
  const [userStats, setUserStats] = useState({ total: 0, active: 0 });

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

  const handleStatsUpdate = useCallback((stats) => {
    setUserStats(stats);
  }, []);

  return (
    <div className={`${styles.container} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      {/* Enhanced Header with Animated Stats */}
      <div className={styles.heroSection}>
        <div className={styles.heroBackground}></div>
        <div className={styles.heroContent}>
          <div className={styles.heroText}>
            <div className={styles.titleGroup}>
              <div className={styles.titleIcon}>👥</div>
              <div>
                <h1 className={styles.title}>User Management</h1>
                <p className={styles.subtitle}>
                  Create and manage team members with precision and ease
                </p>
              </div>
            </div>
            
            <div className={styles.statsContainer}>
              <div className={styles.statCard}>
                <div className={styles.statIcon}>📊</div>
                <div className={styles.statContent}>
                  <div className={styles.statNumber}>{userStats.total}</div>
                  <div className={styles.statLabel}>Total Users</div>
                </div>
                <div className={styles.statWave}></div>
              </div>
              
              <div className={styles.statCard}>
                <div className={styles.statIcon}>✅</div>
                <div className={styles.statContent}>
                  <div className={styles.statNumber}>{userStats.active}</div>
                  <div className={styles.statLabel}>Active Users</div>
                </div>
                <div className={styles.statWave}></div>
              </div>
              
              <div className={styles.statCard}>
                <div className={styles.statIcon}>❄</div>
                <div className={styles.statContent}>
                  <div className={styles.statNumber}>{userStats.total - userStats.active}</div>
                  <div className={styles.statLabel}>Inactive</div>
                </div>
                <div className={styles.statWave}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className={styles.mainGrid}>
        <div className={styles.createSection}>
          <div className={styles.sectionCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIcon}>✨</div>
              <h3>Create New User</h3>
            </div>
            <New 
              onSuccess={showSuccess} 
              onError={showError} 
              onCreated={handleUserCreated} 
            />
          </div>
        </div>
        
        <div className={styles.listSection}>
          <div className={styles.sectionCard}>
            <div className={styles.cardHeader}>
              <div className={styles.cardIcon}>📋</div>
              <h3>User Directory</h3>
            </div>
            <List 
              onSuccess={showSuccess} 
              onError={showError} 
              refreshSignal={refreshSignal}
              onStatsUpdate={handleStatsUpdate}
            />
          </div>
        </div>
      </div>

      {notice?.type === "success" && <Success message={notice.message} />}
      {notice?.type === "error" && <Error message={notice.message} />}
    </div>
  );
}
