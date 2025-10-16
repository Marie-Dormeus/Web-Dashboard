// DashboardInfo.jsx
"use client";

import React, { useEffect, useState } from "react";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCrown, faChartLine } from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/DashboardInfo.module.css";
import { useAuth } from "@/context/AuthContext"; // adjust to your actual path
import { getMe } from "@/lib/api/me"; // adjust path if needed

// Friendly label mapping for roles (customize as needed)
const ROLE_LABELS = {
  SUPERADMIN: "Super Administrator",
  ASSISTANT: "Assistant",
  IT_SUPPORT: "IT Support",
  CUSTOMER_CARE: "Customer Care",
  MARKETING: "Marketing"
};

function formatRole(role) {
  if (!role) return "User";
  return ROLE_LABELS[role] || role.replace(/_/g, ' ').toLowerCase()
    .split(' ')
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join(' ');
}

export default function DashboardInfo({ isSidebarCollapsed }) {
  const { user: authUser, fetchWithAuth } = useAuth();
  const [user, setUser] = useState(() => authUser || null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    // If AuthContext already has user, use it. Otherwise attempt to fetch via fetchWithAuth.
    if (!user) {
      (async () => {
        if (!fetchWithAuth) return;
        setLoading(true);
        try {
          const data = await getMe(fetchWithAuth);
          if (mounted) {
            setUser({ email: data.email, role: data.role });
          }
        } catch (e) {
          // fail silently here — consumer may show login state elsewhere
          // console.error('getMe failed', e);
        } finally {
          if (mounted) setLoading(false);
        }
      })();
    }
    return () => { mounted = false; };
  }, [fetchWithAuth]);

  const displayRole = user?.role ? formatRole(user.role) : 'Loading role...';
  const displayEmailOrStatus = user?.email ? user.email : (loading ? 'Loading...' : 'Not signed in');

  return (
    <div className={`${styles.dashboardHeader} ${isSidebarCollapsed ? styles.expanded : ''}`}>
      <div className={styles.headerContent}>
        <div className={styles.titleSection}>
          <div className={styles.titleWrapper}>
            <FontAwesomeIcon icon={faChartLine} className={styles.titleIcon} />
            <h1 className={styles.title}>Dashboard Overview</h1>
          </div>
          <p className={styles.subtitle}>Welcome back, {displayRole}. Here's your performance summary.</p>
        </div>
        <div className={styles.userRole}>
          <div className={styles.roleBadge}>
            <FontAwesomeIcon icon={faCrown} className={styles.roleIcon} />
            <div className={styles.roleInfo}>
              <span className={styles.roleName}>{displayRole}</span>
              <span className={styles.roleStatus}>{displayEmailOrStatus}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
