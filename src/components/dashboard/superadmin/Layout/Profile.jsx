"use client";
import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Add from "./Add";
import Navbar from "./Navbar";
import styles from "@/css/dashboard/superadmin/profile.module.css";

export default function Profile({ sidebarContent, mainContent }) {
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
        <div className={styles.contentWrapper}>
          <Add isSidebarCollapsed={isSidebarCollapsed}>{mainContent}</Add>
        </div>
      </section>
    </div>
  );
}