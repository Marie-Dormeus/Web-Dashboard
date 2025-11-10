"use client";
import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import UserGroup from "./Users/Search/UserGroup";
import styles from "@/css/dashboard/superadmin/users.module.css";

export default function Users({ sidebarContent }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Sample user data - replace with actual data
  const sampleUser = {
    profilePicture: "/user1.jpg",
    additionalPhotos: ["/user2.jpg", "/user3.jpg"],
    hasSeriousBadge: true,
    hasNightPass: false,
    matchesInitiated: 15,
    matchesCompleted: 8,
    matchCompletedWith: {
      name: "Sarah Johnson",
      photo: "/user4.jpg"
    },
    bio: "Adventure seeker and photography enthusiast. Love hiking and capturing beautiful moments.",
    phoneNumber: "+1 (555) 123-4567",
    username: "adventure_lover",
    gender: "Female"
  };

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
        <UserGroup user={sampleUser} />
      </section>
    </div>
  );
}