"use client";
import React, { useState } from "react";
import Sidebar from "./Sidebar";
import MainLocations from "./Location/MainLocations";
import Navbar from "./Navbar";
import styles from "@/css/dashboard/superadmin/Locations.module.css";

export default function Holder({ sidebarContent, mainContent }) {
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
        <MainLocations isSidebarCollapsed={isSidebarCollapsed}>{mainContent}</MainLocations>
      </section>
    </div>
  );
}