"use client";
import React, { useState } from "react";
import styles from "@/css/dashboard/locations/SearchBox.module.css";

export default function SearchBox({ onSearch }) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // If onSearch returns a promise (async function), await it
      await onSearch(q);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className={styles.searchWrapper} onSubmit={submit}>
      <input
        className={styles.searchInput}
        placeholder="Search username or phone..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
        disabled={loading}
      />
      
      <button
        className={styles.searchBtn}
        type="submit"
        disabled={loading}
      >
        {loading ? "Searching..." : "Search"}
      </button>
    </form>
  );
}
