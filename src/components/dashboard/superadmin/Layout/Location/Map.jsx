// Updated Map.js with improved popup
"use client";

import React, { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import styles from "@/css/dashboard/locations/Map.module.css";
import "leaflet/dist/leaflet.css";

const markerIcon = L.icon({
  iconUrl: "/mark.svg",
  iconRetinaUrl: "/mark.svg",
  iconSize: [48, 48],
  iconAnchor: [24, 48],
  popupAnchor: [0, -48],
});

const DEFAULT_CENTER = [20, 0];
const DEFAULT_ZOOM = 2;

export default function MapView({ users = [] }) {
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const [placeMap, setPlaceMap] = useState({});
  const placeCacheRef = useRef(new Map());
  const brgModuleRef = useRef(null);
  const geojsonLoadedRef = useRef(null);

  // Preload optional browser-reverse-geocoder + geojson
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const mod = await import("browser-reverse-geocoder").catch(() => null);
        if (!mounted) return;
        if (mod) {
          brgModuleRef.current = mod;
          try {
            const r = await fetch("/geojson/cities.json");
            if (r.ok) {
              const gj = await r.json();
              geojsonLoadedRef.current = gj;
            }
          } catch (e) {
            geojsonLoadedRef.current = null;
          }
        }
      } catch (e) {
        console.warn("offline reverse-geocoder not available:", e);
        brgModuleRef.current = null;
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    if (users.length === 0) {
      setMapCenter(DEFAULT_CENTER);
      return;
    }
    const first = users.find((u) => u._marker);
    if (first && first._marker?.lat && first._marker?.lng) {
      setMapCenter([first._marker.lat, first._marker.lng]);
    } else {
      setMapCenter(DEFAULT_CENTER);
    }
  }, [users]);

  const round = (v, decimals = 4) => {
    const f = Math.pow(10, decimals);
    return Math.round(v * f) / f;
  };

  const latLngKey = (lat, lng) => `${round(lat, 4)},${round(lng, 4)}`;

  const resolvePlaceName = async (lat, lng) => {
    if (lat == null || lng == null) return null;
    const key = latLngKey(lat, lng);
    if (placeCacheRef.current.has(key)) {
      return placeCacheRef.current.get(key);
    }

    // Offline lookup logic (unchanged)
    try {
      const brg = brgModuleRef.current;
      const geojson = geojsonLoadedRef.current;
      if (brg && geojson) {
        // ... existing offline lookup logic ...
      }
    } catch (e) {
      console.warn("error trying browser-reverse-geocoder:", e);
    }

    // Fallback to Nominatim
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lng)}&addressdetails=1`;
      const resp = await fetch(url, {
        headers: {
          "Accept": "application/json",
          "User-Agent": "UserLocationMap/1.0"
        }
      });
      if (!resp.ok) throw new Error(`Nominatim failed: ${resp.status}`);
      const json = await resp.json();
      const addr = json.address || {};
      const name =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.hamlet ||
        addr.county ||
        addr.state ||
        (json.display_name ? String(json.display_name).split(",")[0] : null);

      if (name) {
        placeCacheRef.current.set(key, name);
        return name;
      }
      if (json.display_name) {
        placeCacheRef.current.set(key, json.display_name);
        return json.display_name;
      }
      placeCacheRef.current.set(key, null);
      return null;
    } catch (e) {
      console.warn("Reverse geocode failed:", e);
      placeCacheRef.current.set(key, null);
      return null;
    }
  };

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      const newMap = {};
      for (const user of users) {
        if (!user || !user._marker) continue;
        const { lat, lng } = user._marker;
        if (lat == null || lng == null) continue;
        try {
          const name = await resolvePlaceName(lat, lng);
          if (!mounted) return;
          if (name) {
            newMap[user.id] = name;
          } else {
            newMap[user.id] = null;
          }
        } catch (e) {
          console.error("Error resolving place for user", user.id, e);
          newMap[user.id] = null;
        }
      }
      if (mounted) setPlaceMap(prev => ({ ...prev, ...newMap }));
    };

    run();
    return () => { mounted = false; };
  }, [users]);

  return (
    <div className={styles.mapContainer}>
      <MapContainer
        center={mapCenter}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
        zoomControl={true}
        attributionControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        {users.map((user) => {
          if (!user._marker) return null;
          const { lat, lng } = user._marker;

          const avatarSrc = user.profile_image_url ? user.profile_image_url : "/mark.svg";
          const placeName = placeMap[user.id];

          return (
            <Marker
              key={user.id}
              position={[lat, lng]}
              icon={markerIcon}
            >
              <Popup>
                <div className={styles.popup}>
                  <img
                    src={avatarSrc}
                    alt={user.username}
                    className={styles.avatar}
                    onError={(e) => { e.currentTarget.src = "/mark.svg"; }}
                  />
                  <div className={styles.info}>
                    <div className={styles.username}>{user.username}</div>
                    <div 
                      className={styles.status} 
                      data-online={user.is_online}
                    >
                      {user.is_online ? "🟢 Online" : "⚪ Offline"}
                    </div>
                    <div className={`${styles.place} ${
                      placeName === undefined ? styles.loadingPlace : 
                      placeName === null ? styles.unknownPlace : ''
                    }`}>
                      {placeName === undefined ? (
                        <span>Resolving location...</span>
                      ) : placeName === null ? (
                        <span>Unknown location</span>
                      ) : (
                        <span>{placeName}</span>
                      )}
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}