// Success.jsx
"use client";
import React from "react";
import styles from "@/css/dashboard/superadmin/user/Success.module.css";

export default function Success({ message = "Operation completed successfully" }) {
  return (
    <div className={styles.container} role="status" aria-live="polite">
      <div className={styles.box}>
        <div className={styles.icon}>
          <i className="fas fa-check-circle"></i>
        </div>
        <div className={styles.content}>
          <strong className={styles.title}>Success</strong>
          <div className={styles.message}>{message}</div>
        </div>
      </div>
    </div>
  );
}