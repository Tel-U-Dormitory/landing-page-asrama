"use client";

import { useRouter } from "next/navigation";
import styles from "./site.module.css";

// Pengganti deretan chip di layar kecil, supaya gedung tidak perlu digeser satu per satu.
export function BuildingSelect({ items }: { items: readonly { href: string; label: string; active: boolean }[] }) {
  const router = useRouter();
  return (
    <label className={styles.buildingSelect}>
      <span>Pilih gedung</span>
      <select value={items.find((item) => item.active)?.href} onChange={(event) => router.push(event.target.value)}>
        {items.map((item) => <option key={item.href} value={item.href}>{item.label}</option>)}
      </select>
    </label>
  );
}
