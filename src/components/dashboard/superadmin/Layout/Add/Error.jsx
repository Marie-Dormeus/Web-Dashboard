// Error.jsx (if you need to create it)
"use client";
import React from "react";
import styles from "@/css/dashboard/superadmin/user/Error.module.css";

export default function Error({ message = "An error occurred" }) {
  return (
    <div className={styles.container} role="alert" aria-live="assertive">
      <div className={styles.box}>
        <div className={styles.icon}>
          <i className="fas fa-exclamation-triangle"></i>
        </div>
        <div className={styles.content}>
          <strong className={styles.title}>Error</strong>
          <div className={styles.message}>{message}</div>
        </div>
      </div>
    </div>
  );
}