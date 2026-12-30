import Image from "next/image";
import styles from "@/components/site/site.module.css";
import type { PublicSeniorResident } from "./model";

function initials(name: string) {
  return name
    .replace(/\[.*?\]\s*/, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

export function ResidentCard({ resident }: { resident: PublicSeniorResident }) {
  return (
    <article className={styles.srCard}>
      <span className={styles.avatar} aria-hidden="true">
        {initials(resident.name)}
        {resident.photoUrl && <Image unoptimized src={resident.photoUrl} alt="" data-initials={initials(resident.name)} fill sizes="3.5rem" />}
      </span>
      <div>
        <h3 className={styles.srName}>{resident.name}</h3>
        <p className={styles.srMeta}>{resident.role} · {resident.buildingName}</p>
        <p className={styles.srMeta}>Periode {resident.periodLabel}</p>
      </div>
    </article>
  );
}
