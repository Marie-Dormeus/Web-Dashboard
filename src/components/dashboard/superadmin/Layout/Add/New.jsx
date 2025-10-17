// New.jsx
"use client";
import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faUserPlus, faEnvelope, faLock, faUserTag, faSpinner, faShieldAlt, faCaretDown } from '@fortawesome/free-solid-svg-icons';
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
          <FontAwesomeIcon icon={faShieldAlt} />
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
      // Ensure we have a valid access token before making the request (same pattern as Growth)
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
        // handle 401/403 explicitly (fetchWithAuth already attempted a refresh)
        if (res.status === 401 || res.status === 403) {
          onError?.("Unauthorized. Please sign in again.");
        } else {
          const msg = data?.error || data?.message || res.statusText || "Failed to create user";
          onError?.(msg);
        }
        setLoading(false);
        return;
      }

      // Success
      setEmail("");
      setPassword("");
      setRole("ASSISTANT");

      onSuccess?.(`User ${data.email || email} created successfully`);
      onCreated?.(data);
    } catch (err) {
      // network or unexpected error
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
              <FontAwesomeIcon icon={faEnvelope} className={styles.labelIcon} />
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
              <FontAwesomeIcon icon={faLock} className={styles.labelIcon} />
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
              <FontAwesomeIcon icon={faUserTag} className={styles.labelIcon} />
              User Role
            </label>
            <div className={styles.selectWrapper}>
              <select className={styles.select} value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="ASSISTANT">Assistant</option>
                <option value="IT_SUPPORT">IT Support</option>
                <option value="CUSTOMER_CARE">Customer Care</option>
                <option value="MARKETING">Marketing</option>
              </select>
              <FontAwesomeIcon icon={faCaretDown} className={styles.selectArrow} />
            </div>
            <div className={styles.roleHint}>
              Select appropriate role based on user responsibilities
            </div>
          </div>

          <div className={styles.actions}>
            <button className={`${styles.btn} ${loading ? styles.loading : ''}`} type="submit" disabled={loading}>
              {loading ? (
                <>
                  <FontAwesomeIcon icon={faSpinner} className={styles.spinner} />
                  Creating User...
                </>
              ) : (
                <>
                  <FontAwesomeIcon icon={faUserPlus} />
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
