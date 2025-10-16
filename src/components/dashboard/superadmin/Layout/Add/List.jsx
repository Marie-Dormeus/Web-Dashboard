// List.jsx
"use client";
import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { 
  faListUl, 
  faUser, 
  faUserTag, 
  faCircle, 
  faPlay, 
  faPause, 
  faTrash, 
  faSpinner,
  faShieldAlt,
  faUsersSlash,
  faCog,
  faSearch,
  faFilter
} from '@fortawesome/free-solid-svg-icons';
import styles from "@/css/dashboard/superadmin/List.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export default function List({ onSuccess, onError, refreshSignal }) {
  const { fetchWithAuth, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const url = `${API_BASE}/api/admin/users`;
      const res = await fetchWithAuth(url, { method: "GET" });

      let data = {};
      try { data = await res.json(); } catch (err) { data = []; }

      if (!res.ok) throw new Error(data.error || res.statusText || "Failed to fetch users");

      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      onError?.(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [fetchWithAuth, onError]);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  // Fixed search filter - safely handle different ID types
  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      user.email.toLowerCase().includes(searchLower) ||
      String(user.id).toLowerCase().includes(searchLower) || // Convert to string first
      (user.role && user.role.toLowerCase().includes(searchLower));
    
    const matchesStatus = statusFilter === "ALL" || 
                         (statusFilter === "ACTIVE" && user.active) ||
                         (statusFilter === "INACTIVE" && !user.active);
    return matchesSearch && matchesStatus;
  });

  async function handleDelete(id, email) {
    if (!confirm(`Are you sure you want to delete user "${email}"? This action cannot be undone.`)) return;
    try {
      const url = `${API_BASE}/api/admin/users/${id}`;
      const res = await fetchWithAuth(url, { method: "DELETE" });

      let data = {};
      try { data = await res.json(); } catch (err) { data = {}; }

      if (!res.ok) throw new Error(data.error || res.statusText || "Delete failed");

      setUsers((prev) => prev.filter((u) => u.id !== id));
      onSuccess?.(`User "${email}" deleted successfully`);
    } catch (err) {
      onError?.(err.message || "Delete failed");
    }
  }

  async function toggleActive(id, makeActive, email) {
    try {
      const url = `${API_BASE}/api/admin/users/${id}/${makeActive ? "activate" : "deactivate"}`;
      const res = await fetchWithAuth(url, { method: "POST" });

      let data = {};
      try { data = await res.json(); } catch (err) { data = {}; }

      if (!res.ok) throw new Error(data.error || res.statusText || "Operation failed");

      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, active: data.active ?? makeActive } : u))
      );
      onSuccess?.(`User "${email}" ${makeActive ? "activated" : "deactivated"} successfully`);
    } catch (err) {
      onError?.(err.message || "Operation failed");
    }
  }

  if (!user || user.role !== "SUPERADMIN") {
    return (
      <div className={styles.unauthorized}>
        <div className={styles.unauthorizedIcon}>
          <FontAwesomeIcon icon={faShieldAlt} />
        </div>
        <div className={styles.unauthorizedContent}>
          <h3>Access Restricted</h3>
          <p>You must be a SUPERADMIN to view users.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      {/* Enhanced Header with Filters */}
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <div className={styles.iconWrapper}>
            <FontAwesomeIcon icon={faListUl} />
          </div>
          <div>
            <h3 className={styles.title}>User Management</h3>
            <p className={styles.subtitle}>
              {filteredUsers.length} of {users.length} users shown
            </p>
          </div>
        </div>
        
        <div className={styles.controls}>
          <div className={styles.searchWrapper}>
            <FontAwesomeIcon icon={faSearch} className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search users by email, ID, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>
          
          <div className={styles.filterWrapper}>
            <FontAwesomeIcon icon={faFilter} className={styles.filterIcon} />
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className={styles.filterSelect}
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Active Only</option>
              <option value="INACTIVE">Inactive Only</option>
            </select>
          </div>
          
          <button className={styles.refreshBtn} onClick={load} disabled={loading}>
            <FontAwesomeIcon icon={faCog} className={loading ? styles.spinning : ''} />
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.loadingState}>
            <FontAwesomeIcon icon={faSpinner} className={styles.spinner} />
            <span>Loading user data...</span>
            <p>Please wait while we fetch the latest information</p>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th className={styles.userHeader}>
                    <FontAwesomeIcon icon={faUser} />
                    User
                  </th>
                  <th className={styles.roleHeader}>
                    <FontAwesomeIcon icon={faUserTag} />
                    Role
                  </th>
                  <th className={styles.statusHeader}>Status</th>
                  <th className={styles.actionsHeader}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => (
                  <tr key={u.id} className={styles.tableRow}>
                    <td className={styles.userCell}>
                      <div className={styles.userAvatar}>
                        <FontAwesomeIcon icon={faUser} />
                      </div>
                      <div className={styles.userInfo}>
                        <div className={styles.userEmail}>{u.email}</div>
                        <div className={styles.userId}>ID: {String(u.id)}</div> {/* Safely display ID */}
                      </div>
                    </td>
                    <td>
                      <span className={`${styles.roleBadge} ${styles[u.role?.toLowerCase()] || styles.assistant}`}>
                        {u.role?.replace('_', ' ') || 'Unknown'}
                      </span>
                    </td>
                    <td>
                      <div className={`${styles.status} ${u.active ? styles.active : styles.inactive}`}>
                        <FontAwesomeIcon 
                          icon={faCircle} 
                          className={u.active ? styles.statusActive : styles.statusInactive} 
                        />
                        {u.active ? "Active" : "Inactive"}
                      </div>
                    </td>
                    <td className={styles.actions}>
                      <button
                        className={`${styles.actionBtn} ${u.active ? styles.deactivate : styles.activate}`}
                        onClick={() => toggleActive(u.id, !u.active, u.email)}
                        title={u.active ? "Deactivate User" : "Activate User"}
                      >
                        <FontAwesomeIcon icon={u.active ? faPause : faPlay} />
                        <span>{u.active ? "Deactivate" : "Activate"}</span>
                      </button>
                      <button 
                        className={`${styles.actionBtn} ${styles.delete}`}
                        onClick={() => handleDelete(u.id, u.email)}
                        title="Delete User"
                      >
                        <FontAwesomeIcon icon={faTrash} />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan="4" className={styles.emptyState}>
                      <div className={styles.emptyIcon}>
                        <FontAwesomeIcon icon={faUsersSlash} />
                      </div>
                      <h4>No Users Found</h4>
                      <p>
                        {users.length === 0 
                          ? "Create your first user to get started with the system" 
                          : "No users match your current search criteria"}
                      </p>
                      {searchTerm && (
                        <button 
                          className={styles.clearSearchBtn}
                          onClick={() => setSearchTerm("")}
                        >
                          Clear Search
                        </button>
                      )}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}