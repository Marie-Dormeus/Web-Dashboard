import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./Gallery.module.css";
import { useAuth } from "@/context/AuthContext";

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080";

export default function Gallery({ userId }) {
  const { refreshAccessToken, fetchWithAuth } = useAuth();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  useEffect(() => {
    if (!userId) { setPhotos([]); return; }
    let mounted = true;
    const load = async () => {
      setLoading(true);
      const ok = await refreshAccessToken();
      if (!ok) { setLoading(false); return; }
      try {
        const url = `${API_BASE}/api/dating/users/${userId}/photos`;
        const res = await fetchWithAuth(url, { method: "GET" });
        if (!res.ok) return;
        const data = await res.json();
        if (!mounted) return;
        setPhotos(data || []);
      } catch (e) {
        console.error(e);
      } finally { if (mounted) setLoading(false); }
    };
    load();
    return () => { mounted = false; };
  }, [userId, refreshAccessToken, fetchWithAuth]);

  // lock scroll while modal open & handle ESC to close
  useEffect(() => {
    if (!selectedPhoto) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e) => {
      if (e.key === "Escape") setSelectedPhoto(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow || "";
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedPhoto]);

  if (!userId) {
    return (
      <div className={styles.placeholder}>
        <span className={styles.placeholderIcon}>🖼️</span>
        <h4>Photo Gallery</h4>
        <p>Select a user to view their photos</p>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.header}>
        <div className={styles.titleSection}>
          <span className={styles.icon}>🖼️</span>
          <div>
            <h3 className={styles.title}>Photo Gallery</h3>
            <p className={styles.subtitle}>{photos.length} photos available</p>
          </div>
        </div>
        <div className={styles.actions}>
          <button className={styles.actionBtn} aria-label="Download all">
            <span>📥</span>
          </button>
          <button className={styles.actionBtn} aria-label="Refresh">
            <span>🔄</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className={styles.loading}>
          <div className={styles.loadingSpinner}></div>
          <span>Loading photos...</span>
        </div>
      ) : photos.length === 0 ? (
        <div className={styles.empty}>
          <span className={styles.emptyIcon}>📷</span>
          <h4>No Photos Yet</h4>
          <p>This user hasn't uploaded any photos</p>
        </div>
      ) : (
        <div className={styles.grid}>
          {photos.map((p, i) => (
            <div
              className={styles.cell}
              key={i}
              onClick={() => setSelectedPhoto(p)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter") setSelectedPhoto(p); }}
            >
              <img
                src={`https://app.fyndr.live/uploads/${p.photo_url}`}
                alt={`photo-${i}`}
                loading="lazy"
              />
              <div className={styles.overlay}>
                <span className={styles.viewIcon}>👁️</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPhoto &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className={styles.modal}
            onClick={() => setSelectedPhoto(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Image preview"
          >
            <div
              className={styles.modalContent}
              onClick={(e) => e.stopPropagation()}
            >
              <button
                className={styles.closeModal}
                onClick={() => setSelectedPhoto(null)}
                aria-label="Close preview"
              >
                ✕
              </button>

              {/* centered contained image */}
              <img
                src={`https://app.fyndr.live/uploads/${selectedPhoto.photo_url}`}
                alt="Enlarged view"
                draggable={false}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
