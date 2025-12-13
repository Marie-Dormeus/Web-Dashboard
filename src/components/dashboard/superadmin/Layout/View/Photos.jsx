"use client";
import React, { useEffect, useState } from "react";
import styles from "@/css/dashboard/superadmin/View.module.css";

export default function Photos({ open = false, photos = [], username = "", onClose }) {
  const [visible, setVisible] = useState(false);
  const [fullscreenImage, setFullscreenImage] = useState(null);
  const [loadingImages, setLoadingImages] = useState({});

  useEffect(() => {
    if (open) {
      setVisible(true);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      const timer = setTimeout(() => setVisible(false), 350);
      return () => clearTimeout(timer);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const handleImageLoad = (index) => {
    setLoadingImages(prev => ({ ...prev, [index]: false }));
  };

  const handleImageError = (index, photoUrl, fullUrl) => {
    setLoadingImages(prev => ({ ...prev, [index]: false }));
    console.error(`Failed to load image at index ${index}:`, { photoUrl, fullUrl });
  };

  const openFullscreen = (imageSrc, index) => {
    setFullscreenImage({ src: imageSrc, index });
  };

  const closeFullscreen = () => {
    setFullscreenImage(null);
  };

  if (!open && !visible) {
    return null;
  }

  return (
    <>
      <div 
        className={styles.photosOverlay} 
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className={`${styles.photosPanel} ${open ? styles.photosPanelOpen : ''}`}>
          <div className={styles.photosHeader}>
            <div className={styles.photosTitleContainer}>
              <h2 className={styles.photosTitle}>
                {username || "User"} pictures
              </h2>
              <p className={styles.photosSubtitle}>
                View and manage user photos
                {photos.length > 0 && (
                  <span className={styles.photosCounter}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ marginRight: "4px" }}>
                      <path d="M21 19V5C21 3.9 20.1 3 19 3H5C3.9 3 3 3.9 3 5V19C3 20.1 3.9 21 5 21H19C20.1 21 21 20.1 21 19ZM8.5 13.5L11 16.51L14.5 12L19 18H5L8.5 13.5Z"/>
                    </svg>
                    {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                  </span>
                )}
              </p>
            </div>
            <button
              className={styles.photosCloseButton}
              onClick={onClose}
              aria-label="Close photos"
            >
              ×
            </button>
          </div>

          <div className={styles.photosGridContainer}>
            {photos.length === 0 ? (
              <div className={styles.photosEmptyState}>
                <div className={styles.photosEmptyIcon}>📷</div>
                <h3 className={styles.photosEmptyTitle}>No Photos Found</h3>
                <p className={styles.photosEmptyText}>
                  This user hasn't uploaded any photos yet.
                </p>
              </div>
            ) : (
              <div className={styles.photosGrid}>
                {photos.map((photo, index) => {
                  const imageUrl = photo.fullUrl || photo.photoUrl;
                  const isLoading = loadingImages[index] !== false;
                  
                  return (
                    <div key={`photo-${index}`} className={styles.photoCard}>
                      <div className={styles.photoImageContainer}>
                        {isLoading && <div className={styles.photoLoading}></div>}
                        
                        <span className={styles.photoIndex}>{index + 1}</span>
                        
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={`Photo ${index + 1}`}
                            className={styles.photoImage}
                            style={{ display: isLoading ? 'none' : 'block' }}
                            onLoad={() => handleImageLoad(index)}
                            onError={() => handleImageError(index, photo.photoUrl, photo.fullUrl)}
                            onClick={() => openFullscreen(imageUrl, index)}
                          />
                        ) : (
                          <div className={styles.photoError}>
                            <div className={styles.photoErrorIcon}>⚠️</div>
                            <p>Image unavailable</p>
                          </div>
                        )}
                      </div>
                      
                      <div className={styles.photoActions}>
                        <button
                          className={`${styles.photoActionButton} ${styles.primary}`}
                          onClick={() => window.open(imageUrl, '_blank')}
                          disabled={!imageUrl}
                        >
                          View Original
                        </button>
                        <button
                          className={styles.photoActionButton}
                          onClick={() => openFullscreen(imageUrl, index)}
                          disabled={!imageUrl}
                        >
                          Fullscreen
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Fullscreen Modal */}
      {fullscreenImage && (
        <div className={styles.photoFullscreen} onClick={closeFullscreen}>
          <button
            className={styles.photoFullscreenClose}
            onClick={closeFullscreen}
            aria-label="Close fullscreen"
          >
            ×
          </button>
          <span className={styles.photoFullscreenIndex}>
            {fullscreenImage.index + 1} / {photos.length}
          </span>
          <img
            src={fullscreenImage.src}
            alt={`Fullscreen photo ${fullscreenImage.index + 1}`}
            className={styles.photoFullscreenImage}
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}