"use client";
import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import Shell from "./Transactions/Shell";
import styles from "@/css/dashboard/superadmin/transaction.module.css";

export default function Transaction({ sidebarContent, mainContent }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className={`${styles.holder} ${isSidebarCollapsed ? styles.sidebarCollapsed : ''}`}>
      <aside className={styles.sidebarWrapper}>
        <Sidebar 
          onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          isCollapsed={isSidebarCollapsed}
        >
          {sidebarContent}
        </Sidebar>
      </aside>

      <section className={styles.mainWrapper}>
        <Navbar/>
        <Shell />
      </section>
    </div>
  );
}