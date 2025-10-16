import React from "react";
import styles from "@/css/dashboard/superadmin/Main.module.css";
import DashboardInfo from "../Main/DashboardInfo";
import TotalUsers from "../Main/TotalUsers";
import ActiveMatches from "../Main/ActiveMatches";
import Conversations from "../Main/Conversations";
import Revenue from "../Main/Revenue";
import Wallet from "../Main/Wallet";
import Withdrawals from "../Main/Withdrawals";
import Detail from "./Detail/Detail";
import View from "./View/View";

export default function Main({ children, isSidebarCollapsed }) {
  return (
    <main className={`${styles.main} ${isSidebarCollapsed ? styles.expanded : ''}`} role="main">
      {children ?? (
        <>
          <DashboardInfo isSidebarCollapsed={isSidebarCollapsed} />
          <div className={styles.metricsGrid}>
            <TotalUsers isSidebarCollapsed={isSidebarCollapsed} />
            <ActiveMatches isSidebarCollapsed={isSidebarCollapsed} />
            <Conversations isSidebarCollapsed={isSidebarCollapsed} />
            <Revenue isSidebarCollapsed={isSidebarCollapsed} />
            <Wallet isSidebarCollapsed={isSidebarCollapsed} />
            <Withdrawals isSidebarCollapsed={isSidebarCollapsed} />
          </div>
          <Detail/>
          <View isSidebarCollapsed={isSidebarCollapsed}/>
        </>
      )}
    </main>
  );
}