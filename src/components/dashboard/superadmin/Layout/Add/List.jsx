// List.jsx - Enhanced Design
"use client";
import React, { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import styles from "@/css/dashboard/superadmin/List.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export default function List({ onSuccess, onError, refreshSignal, onStatsUpdate }) {
  const { fetchWithAuth, user, refreshAccessToken } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [roleFilter, setRoleFilter] = useState("ALL");

  const load = useCallback(async () => {
    setLoading(true);

    try {
      // Ensure token exists / is valid before making request
      const ok = await refreshAccessToken();
      if (!ok) {
        // No valid token: clear state and bail out
        setUsers([]);
        onStatsUpdate?.({ total: 0, active: 0 });
        setLoading(false);
        return;
      }

      const url = `${API_BASE}/api/admin/users`;
      const res = await fetchWithAuth(url, { method: "GET" });

      let data = {};
      try { data = await res.json(); } catch (err) { data = []; }

      if (!res.ok) throw new Error(data.error || res.statusText || "Failed to fetch users");

      const usersArray = Array.isArray(data) ? data : [];
      setUsers(usersArray);
      
      const total = usersArray.length;
      const active = usersArray.filter(u => u.active).length;
      onStatsUpdate?.({ total, active });
    } catch (err) {
      onError?.(err.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  }, [fetchWithAuth, onError, onStatsUpdate, refreshAccessToken]);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  const filteredUsers = users.filter(user => {
    const searchLower = searchTerm.toLowerCase();
    const matchesSearch = 
      user.email.toLowerCase().includes(searchLower) ||
      String(user.id).toLowerCase().includes(searchLower) ||
      (user.role && user.role.toLowerCase().includes(searchLower));
    
    const matchesStatus = statusFilter === "ALL" || 
                         (statusFilter === "ACTIVE" && user.active) ||
                         (statusFilter === "INACTIVE" && !user.active);
    
    const matchesRole = roleFilter === "ALL" || user.role === roleFilter;
    
    return matchesSearch && matchesStatus && matchesRole;
  });

  async function handleDelete(id, email) {
    if (!confirm(`🗑️ Are you sure you want to delete user "${email}"? This action cannot be undone.`)) return;

    setLoading(true);
    try {
      const ok = await refreshAccessToken();
      if (!ok) {
        setLoading(false);
        onError?.("Authentication required. Please sign in again.");
        return;
      }

      const url = `${API_BASE}/api/admin/users/${id}`;
      const res = await fetchWithAuth(url, { method: "DELETE" });

      let data = {};
      try { data = await res.json(); } catch (err) { data = {}; }

      if (!res.ok) throw new Error(data.error || res.statusText || "Delete failed");

      setUsers((prev) => prev.filter((u) => u.id !== id));
      onSuccess?.(`✅ User "${email}" deleted successfully`);
      // reload stats and list
      await load();
    } catch (err) {
      onError?.(err.message || "Delete failed");
    } finally {
      setLoading(false);
    }
  }

  async function toggleActive(id, makeActive, email) {
    setLoading(true);
    try {
      const ok = await refreshAccessToken();
      if (!ok) {
        setLoading(false);
        onError?.("Authentication required. Please sign in again.");
        return;
      }

      const url = `${API_BASE}/api/admin/users/${id}/${makeActive ? "activate" : "deactivate"}`;
      const res = await fetchWithAuth(url, { method: "POST" });

      let data = {};
      try { data = await res.json(); } catch (err) { data = {}; }

      if (!res.ok) throw new Error(data.error || res.statusText || "Operation failed");

      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, active: data.active ?? makeActive } : u))
      );
      onSuccess?.(`${makeActive ? '✅' : '⏸️'} User "${email}" ${makeActive ? "activated" : "deactivated"} successfully`);
      // refresh stats/list
      await load();
    } catch (err) {
      onError?.(err.message || "Operation failed");
    } finally {
      setLoading(false);
    }
  }

  if (!user || user.role !== "SUPERADMIN") {
    return (
      <div className={styles.unauthorized}>
        <div className={styles.unauthorizedContent}>
          <div className={styles.unauthorizedIcon}>🚫</div>
          <div className={styles.unauthorizedText}>
            <h3>Access Restricted</h3>
            <p>Superadmin privileges required to view users</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      {/* Enhanced Controls */}
      <div className={styles.controls}>
        <div className={styles.searchContainer}>
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="text"
              placeholder="Search users by email, ID, or role..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
            {searchTerm && (
              <button 
                className={styles.clearSearch}
                onClick={() => setSearchTerm("")}
              >
                ✕
              </button>
            )}
          </div>
        </div>
        
        <div className={styles.filters}>
          <div className={styles.filterGroup}>
            <span className={styles.filterIcon}>📊</span>
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className={styles.filterSelect}
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">✅ Active</option>
              <option value="INACTIVE">⏸️ Inactive</option>
            </select>
          </div>
          
          <div className={styles.filterGroup}>
            <span className={styles.filterIcon}>👥</span>
            <select 
              value={roleFilter} 
              onChange={(e) => setRoleFilter(e.target.value)}
              className={styles.filterSelect}
            >
              <option value="ALL">All Roles</option>
              <option value="ASSISTANT">👨‍💼 Assistant</option>
              <option value="IT_SUPPORT">💻 IT Support</option>
              <option value="CUSTOMER_CARE">🤝 Customer Care</option>
              <option value="MARKETING">📈 Marketing</option>
            </select>
          </div>
          
          <button 
            className={`${styles.refreshButton} ${loading ? styles.loading : ''}`}
            onClick={load} 
            disabled={loading}
          >
            <span className={styles.refreshIcon}>🔄</span>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className={styles.tableContainer}>
        {loading ? (
          <div className={styles.loadingState}>
            <div className={styles.loadingIcon}>⏳</div>
            <span className={styles.loadingText}>Loading user data...</span>
            <p className={styles.loadingSubtext}>Please wait while we fetch the latest information</p>
          </div>
        ) : (
          <div className={styles.tableWrapper}>
            {filteredUsers.length > 0 ? (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th className={styles.tableHeader}>User</th>
                    <th className={styles.tableHeader}>Role</th>
                    <th className={styles.tableHeader}>Status</th>
                    <th className={styles.tableHeader}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUsers.map((u, index) => (
                    <tr 
                      key={u.id} 
                      className={styles.tableRow}
                      style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <td className={styles.userCell}>
                        <div className={styles.userAvatar}>
                          {u.active ? '😊' : '😴'}
                        </div>
                        <div className={styles.userInfo}>
                          <div className={styles.userEmail}>{u.email}</div>
                          <div className={styles.userId}>ID: {String(u.id)}</div>
                        </div>
                      </td>
                      <td>
                        <span className={`${styles.roleBadge} ${styles[u.role?.toLowerCase()] || styles.assistant}`}>
                          {u.role?.replace('_', ' ') || 'Unknown'}
                        </span>
                      </td>
                      <td>
                        <div className={`${styles.status} ${u.active ? styles.active : styles.inactive}`}>
                          <span className={styles.statusIcon}>
                            {u.active ? '✅' : '⏸️'}
                          </span>
                          {u.active ? "Active" : "Inactive"}
                        </div>
                      </td>
                      <td className={styles.actions}>
                        <button
                          className={`${styles.actionButton} ${u.active ? styles.deactivate : styles.activate}`}
                          onClick={() => toggleActive(u.id, !u.active, u.email)}
                          title={u.active ? "Deactivate User" : "Activate User"}
                        >
                          <span className={styles.actionIcon}>
                            {u.active ? '⏸️' : '▶️'}
                          </span>
                        </button>
                        <button 
                          className={`${styles.actionButton} ${styles.delete}`}
                          onClick={() => handleDelete(u.id, u.email)}
                          title="Delete User"
                        >
                          <span className={styles.actionIcon}>🗑️</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📭</div>
                <h4 className={styles.emptyTitle}>No Users Found</h4>
                <p className={styles.emptyText}>
                  {users.length === 0 
                    ? "Get started by creating your first user" 
                    : "No users match your current search criteria"}
                </p>
                {searchTerm && (
                  <button 
                    className={styles.clearButton}
                    onClick={() => setSearchTerm("")}
                  >
                    🔄 Clear Search
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
