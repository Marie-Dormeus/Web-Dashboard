// components/Search/Picture.jsx
import React from "react";
import styles from "./Picture.module.css";

export default function Picture({ user }) {
  const img = user?.profile_image_url ? `https://app.fyndr.live/uploads/${user.profile_image_url}` : "/s.png";
  
  return (
    <div className={styles.wrap}>
      <div className={styles.imageContainer}>
        <img src={img} alt={user?.username || "profile"} className={styles.image} />
        <div className={styles.imageOverlay}>
          <div className={styles.overlayContent}>
            <span className={styles.viewIcon}>🎯</span>
            <span className={styles.viewText}> Profile picture</span>
          </div>
        </div>
      </div>
      {user && (
        <div className={styles.userStatus}>
          <div className={styles.statusIndicator}></div>
          <span>Currently Active</span>
        </div>
      )}
    </div>
  );
}