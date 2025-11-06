"use client";
import React, { useState } from "react";
import styles from "@/css/dashboard/superadmin/shell.module.css";
import C2B from "./C2B";
import Revenue from "./Revenue";

const FILTERS = [
  "Today",
  "Yesterday",
  "Last 3 days",
  "Last 7 days",
  "Last 14 days",
  "Last 30 days",
  "Last 60 days",
  "Last 3 months",
  "Last 6 months",
  "Last 12 months"
];

export default function Shell() {
  const [filter, setFilter] = useState("Last 7 days");

  return (
    <div className={styles.shell}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <h1 className={styles.title}>📊 Revenue Dashboard</h1>
          <p className={styles.subtitle}>Monitor and analyze payment activities in real-time</p>
        </div>
        
        <div className={styles.toolbar}>
          <div className={styles.filterWrap}>
            <span className={styles.filterIcon}>📅</span>
            <div className={styles.filterContent}>
              <label htmlFor="range" className={styles.filterLabel}>Date Range</label>
              <select
                id="range"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className={styles.select}
              >
                {FILTERS.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className={styles.statsOverview}>
        <C2B filter={filter} />
      </div>

      <div className={styles.content}>
        <Revenue filter={filter} />
      </div>
    </div>
  );
}