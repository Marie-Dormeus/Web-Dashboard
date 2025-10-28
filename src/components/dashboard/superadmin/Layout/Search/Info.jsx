// components/Search/Info.jsx
import React from "react";
import styles from "./Info.module.css";

export default function Info({ user }) {
  if (!user) {
    return (
      <div className={styles.placeholder}>
        <span className={styles.placeholderIcon}>👤</span>
        <h3>No User Selected</h3>
        <p>Select a user from search results to view their profile details</p>
      </div>
    );
  }

  const infoFields = [
    { icon: "👤", label: "Username", value: user.username },
    { icon: "📱", label: "Phone", value: user.phone_number },
    { icon: "⚧️", label: "Gender", value: user.gender },
    { icon: "🎂", label: "Age", value: user.age ?? "—" },
    { icon: "📍", label: "Latitude", value: user.latitude ?? "—" },
    { icon: "📍", label: "Longitude", value: user.longitude ?? "—" }
  ];

  return (
    <div className={styles.infoCard}>
      <div className={styles.cardHeader}>
        <span className={styles.headerIcon}>📋</span>
        <h3 className={styles.cardTitle}>Profile Information</h3>
      </div>
      
      <div className={styles.fieldsGrid}>
        {infoFields.map((field, index) => (
          <div key={index} className={styles.field}>
            <div className={styles.fieldHeader}>
              <span className={styles.fieldIcon}>{field.icon}</span>
              <span className={styles.fieldLabel}>{field.label}</span>
            </div>
            <div className={styles.fieldValue}>{field.value}</div>
          </div>
        ))}
      </div>
      
      <div className={styles.bioSection}>
        <div className={styles.bioHeader}>
          <span className={styles.bioIcon}>📝</span>
          <span className={styles.bioLabel}>Bio</span>
        </div>
        <div className={styles.bioContent}>
          {user.bio || "No bio provided"}
        </div>
      </div>
    </div>
  );
}