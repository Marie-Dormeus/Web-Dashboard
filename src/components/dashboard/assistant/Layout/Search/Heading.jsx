// components/Search/Heading.jsx
import React from "react";
import styles from "./Heading.module.css";

export default function Heading() {
  return (
    <div className={styles.heading}>
      <div className={styles.iconWrapper}>
        <span className={styles.icon}>👤</span>
      </div>
      <div className={styles.textContent}>
        <h1 className={styles.title}>User Profile Dashboard</h1>
        <p className={styles.subtitle}>Discover, analyze and manage user profiles with ease</p>
      </div>
    </div>
  );
}