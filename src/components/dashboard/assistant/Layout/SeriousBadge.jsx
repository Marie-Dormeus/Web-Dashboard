"use client";
import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Main from "./SeriousBadge/Main";
import Navbar from "./Navbar";
import styles from "@/css/dashboard/superadmin/nightpass.module.css";

export default function NightPass({ sidebarContent, mainContent }) {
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
        <Main isSidebarCollapsed={isSidebarCollapsed}>{mainContent}</Main>
      </section>
    </div>
  );
}