// New.jsx - Enhanced Design
"use client";
import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import styles from "@/css/dashboard/superadmin/New.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "";

export default function New({ onSuccess, onError, onCreated }) {
  const { fetchWithAuth, user, refreshAccessToken } = useAuth();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    role: "ASSISTANT"
  });
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  if (!user || user.role !== "SUPERADMIN") {
    return (
      <div className={styles.unauthorized}>
        <div className={styles.unauthorizedContent}>
          <div className={styles.unauthorizedIcon}>🚫</div>
          <div className={styles.unauthorizedText}>
            <h3>Access Restricted</h3>
            <p>Superadmin privileges required to create users</p>
          </div>
        </div>
      </div>
    );
  }

  const handleChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleFocus = (field) => {
    setFocusedField(field);
  };

  const handleBlur = () => {
    setFocusedField(null);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    
    setLoading(true);

    try {
      // Ensure token exists / is valid before making request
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
        body: JSON.stringify(formData),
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

      setFormData({ email: "", password: "", role: "ASSISTANT" });
      onSuccess?.(`🎉 User ${data.email || formData.email} created successfully`);
      onCreated?.(data);
    } catch (err) {
      onError?.(err?.message || "Create user failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.wrapper}>
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.inputGroup}>
          <label className={styles.label}>
            <span className={styles.labelIcon}>📧</span>
            Email Address
          </label>
          <div className={`${styles.inputContainer} ${focusedField === 'email' ? styles.focused : ''}`}>
            <input
              className={styles.input}
              required
              value={formData.email}
              onChange={(e) => handleChange("email", e.target.value)}
              onFocus={() => handleFocus('email')}
              onBlur={handleBlur}
              type="email"
              autoComplete="email"
              placeholder="Enter user's email address"
            />
            <div className={styles.inputGlow}></div>
          </div>
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.label}>
            <span className={styles.labelIcon}>🔒</span>
            Password
          </label>
          <div className={`${styles.inputContainer} ${focusedField === 'password' ? styles.focused : ''}`}>
            <input
              className={styles.input}
              required
              type="password"
              value={formData.password}
              onChange={(e) => handleChange("password", e.target.value)}
              onFocus={() => handleFocus('password')}
              onBlur={handleBlur}
              autoComplete="new-password"
              placeholder="Create a secure password"
            />
            <div className={styles.inputGlow}></div>
          </div>
          <div className={styles.hint}>
            💡 Use a strong password with letters, numbers, and symbols
          </div>
        </div>

        <div className={styles.inputGroup}>
          <label className={styles.label}>
            <span className={styles.labelIcon}>👤</span>
            User Role
          </label>
          <div className={`${styles.selectContainer} ${focusedField === 'role' ? styles.focused : ''}`}>
            <select 
              className={styles.select} 
              value={formData.role} 
              onChange={(e) => handleChange("role", e.target.value)}
              onFocus={() => handleFocus('role')}
              onBlur={handleBlur}
            >
              <option value="ASSISTANT">👨‍💼 Assistant</option>
              <option value="IT_SUPPORT">💻 IT Support</option>
              <option value="CUSTOMER_CARE">🤝 Customer Care</option>
              <option value="MARKETING">📈 Marketing</option>
            </select>
            <div className={styles.selectArrow}>▼</div>
            <div className={styles.inputGlow}></div>
          </div>
          <div className={styles.hint}>
            🎯 Select appropriate role based on user responsibilities
          </div>
        </div>

        <button 
          className={`${styles.submitButton} ${loading ? styles.loading : ''}`} 
          type="submit" 
          disabled={loading}
        >
          <span className={styles.buttonContent}>
            {loading ? (
              <>
                <span className={styles.spinner}>⏳</span>
                Creating User...
              </>
            ) : (
              <>
                <span className={styles.buttonIcon}>✨</span>
                Create User Account
              </>
            )}
          </span>
          <div className={styles.buttonShine}></div>
        </button>
      </form>
    </div>
  );
}
