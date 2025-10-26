// New.jsx
"use client";
import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import styles from "@/css/dashboard/superadmin/New.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export default function New({ onSuccess, onError, onCreated }) {
  const { fetchWithAuth, user, refreshAccessToken } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("ASSISTANT");
  const [loading, setLoading] = useState(false);

  if (!user || user.role !== "SUPERADMIN") {
    return (
      <div className={styles.unauthorized}>
        <div className={styles.unauthorizedIcon}>
          <span>🛡️</span>
        </div>
        <div className={styles.unauthorizedContent}>
          <h3>Access Restricted</h3>
          <p>You must be a SUPERADMIN to add users.</p>
        </div>
      </div>
    );
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);

    try {
      const ok = await refreshAccessToken();
      if (!ok) {
        setLoading(false);
        onError?.("Authentication required. Please sign in again.");
        return;
      }

      const url = `${API_BASE}/api/admin/users`;
      const res = await fetchWithAuth(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });

      let data = {};
      try { data = await res.json(); } catch (err) { data = {}; }

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          onError?.("Unauthorized. Please sign in again.");
        } else {
          const msg = data?.error || data?.message || res.statusText || "Failed to create user";
          onError?.(msg);
        }
        setLoading(false);
        return;
      }

      setEmail("");
      setPassword("");
      setRole("ASSISTANT");

      onSuccess?.(`User ${data.email || email} created successfully`);
      onCreated?.(data);
    } catch (err) {
      onError?.(err?.message || "Create user failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.formContainer}>
        <form onSubmit={handleSubmit} className={styles.form}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>
              <span className={styles.labelIcon}>✉️</span>
              Email Address
            </label>
            <div className={styles.inputWrapper}>
              <input
                className={styles.input}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                autoComplete="email"
                placeholder="user@company.com"
              />
              <div className={styles.inputFocus}></div>
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>
              <span className={styles.labelIcon}>🔒</span>
              Password
            </label>
            <div className={styles.inputWrapper}>
              <input
                className={styles.input}
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="new-password"
                placeholder="Enter secure password"
              />
              <div className={styles.inputFocus}></div>
            </div>
            <div className={styles.passwordHint}>
              Use a strong password with letters, numbers, and symbols
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>
              <span className={styles.labelIcon}>🎯</span>
              User Role
            </label>
            <div className={styles.selectWrapper}>
              <select className={styles.select} value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="ASSISTANT">Assistant 👨‍💼</option>
                <option value="IT_SUPPORT">IT Support 💻</option>
                <option value="CUSTOMER_CARE">Customer Care 🤝</option>
                <option value="MARKETING">Marketing 📈</option>
              </select>
              <span className={styles.selectArrow}>▼</span>
            </div>
            <div className={styles.roleHint}>
              Select appropriate role based on user responsibilities
            </div>
          </div>

          <div className={styles.actions}>
            <button className={`${styles.btn} ${loading ? styles.loading : ''}`} type="submit" disabled={loading}>
              {loading ? (
                <>
                  <span className={styles.spinner}>⏳</span>
                  Creating User...
                </>
              ) : (
                <>
                  <span>🚀</span>
                  Create User Account
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}