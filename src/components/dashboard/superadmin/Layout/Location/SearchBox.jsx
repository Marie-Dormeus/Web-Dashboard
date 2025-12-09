"use client";
import React, { useState } from "react";
import styles from "@/css/dashboard/locations/SearchBox.module.css";

export default function SearchBox({ onSearch }) {
  const [q, setQ] = useState("");

  const submit = (e) => {
    e.preventDefault();
    onSearch(q);
  };

  return (
    <form className={styles.searchWrapper} onSubmit={submit}>
      <input
        className={styles.searchInput}
        placeholder="Search username or phone..."
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button className={styles.searchBtn} type="submit">Search</button>
    </form>
  );
}
