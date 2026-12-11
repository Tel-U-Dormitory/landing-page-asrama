"use client";

import Link from "next/link";
import { useState } from "react";
import type { BuildingDto } from "@/features/public-content/phase6-contracts";
import { dormitoryGuide } from "@/features/site-content/buildings";
import styles from "./cinematic.module.css";

export function BuildingExplorer({
  buildings,
  profileSlugs,
  failed = false,
}: {
  buildings: readonly BuildingDto[];
  profileSlugs: readonly string[];
  failed?: boolean;
}) {
  const [index, setIndex] = useState(0);

  if (buildings.length === 0) {
    return (
      <section id="gedung" className={styles.explorer} aria-labelledby="gedung-judul">
        <div>
          <h2 id="gedung-judul">Jelajahi gedung asrama</h2>
          <p>{failed ? "Daftar gedung belum dapat dimuat saat ini." : "Belum ada gedung aktif yang tersedia."}</p>
        </div>
      </section>
    );
  }

  const safeIndex = Math.min(index, buildings.length - 1);
  const building = buildings[safeIndex];
  const labelSuffix = building.officialName ? ` · ${building.officialName}` : "";
  const metaHeader = [
    building.campusCode,
    building.group ? `Asrama ${building.group}` : null,
  ].filter(Boolean).join(" · ");

  return (
    <section id="gedung" className={styles.explorer} aria-labelledby="gedung-judul">
      <div>
        <h2 id="gedung-judul">Jelajahi gedung asrama</h2>
        <label htmlFor="pilih-gedung">Pilih salah satu dari {buildings.length} gedung</label>
        <select id="pilih-gedung" value={safeIndex} onChange={(event) => setIndex(Number(event.target.value))}>
          {buildings.map((item, position) => (
            <option key={item.slug} value={position}>
              {item.name}{item.officialName ? ` · ${item.officialName}` : ""}
            </option>
          ))}
        </select>
        <div className={styles.explorerControls}>
          <button type="button" disabled={safeIndex === 0} onClick={() => setIndex(safeIndex - 1)}>← Sebelumnya</button>
          <button type="button" disabled={safeIndex === buildings.length - 1} onClick={() => setIndex(safeIndex + 1)}>Berikutnya →</button>
        </div>
      </div>
      <div className={styles.explorerResult} aria-live="polite" aria-atomic="true">
        <div key={building.slug} className={styles.explorerEntry}>
          {metaHeader && <span>{metaHeader}</span>}
          <h3>{building.name}{labelSuffix}</h3>
          <p>
            {building.group
              ? `Hunian mahasiswa Asrama ${building.group} Telkom University.`
              : "Hunian mahasiswa Telkom University Dormitory."}
          </p>
          {profileSlugs.includes(building.slug) && (
            <Link href={`/senior-resident?gedung=${encodeURIComponent(building.slug)}#profil`} prefetch={false}>
              Lihat Senior Resident {building.name}
            </Link>
          )}
        </div>
        <a className={styles.explorerSource} href={dormitoryGuide}>Panduan fasilitas Telkom University ↗</a>
      </div>
    </section>
  );
}
