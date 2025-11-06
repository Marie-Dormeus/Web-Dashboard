"use client";
import React from "react";
import styles from "@/css/dashboard/superadmin/Revenue.module.css";
import TransactionStats from "./TransactionStats";
import TransactionTable from "./TransactionTable";

export default function Revenue({ filter }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.statsSection}>
        <TransactionStats filter={filter} />
      </div>
      <div className={styles.tableSection}>
        <TransactionTable filter={filter} />
      </div>
    </div>
  );
}