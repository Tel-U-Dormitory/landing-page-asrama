import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/telkom-dorm.png";
import { pickPhoto } from "@/features/site-content/photo-helpers";
import type { Photo } from "@/features/site-content/story";
import styles from "./site.module.css";

const explore = [
  { href: "/asrama", label: "Kehidupan asrama", arrow: "right" },
  { href: "/senior-resident", label: "Senior Resident", arrow: "left" },
  { href: "/events", label: "Kegiatan", arrow: "right" },
] as const;

const info = [
  { href: "/asrama", label: "Kehidupan asrama" },
  { href: "/berita?kategori=pengumuman", label: "Pengumuman" },
  { href: "/berita", label: "Berita dan dokumentasi" },
] as const;

export function SiteFooter({ nav, aerial = [], closeUps = [] }: {
  nav: readonly { href: string; label: string }[]; aerial?: readonly Photo[]; closeUps?: readonly Photo[];
}) {
  const photoA = pickPhoto(closeUps, 3);
  const photoB = pickPhoto(aerial, 1);
  return (
    <footer className={styles.footer}>
      <section className={styles.cta} data-tone="dark" aria-labelledby="ajakan-judul">
        <div className={styles.ctaCopy}>
        {(photoA || photoB) && (
          <div className={styles.ctaPhotos} aria-hidden="true">
            {photoA && <span><Image unoptimized src={photoA.src} alt="" fill sizes="(max-width: 48rem) 40vw, 22vw" style={{ objectPosition: photoA.focus }} /></span>}
            {photoB && <span><Image unoptimized src={photoB.src} alt="" fill sizes="(max-width: 48rem) 36vw, 18vw" style={{ objectPosition: photoB.focus }} /></span>}
          </div>
        )}
        <h2 id="ajakan-judul" className={styles.ctaTitle}>Ayo<br />jelajahi!</h2>
        </div>
        <ul className={styles.ctaLinks}>
          {explore.map((item) => (
            <li key={item.href}>
              <Link href={item.href} prefetch={false} className={`${styles.btn3d} ${styles.btn3dBig}`}>
                {item.arrow === "left" && <span aria-hidden="true">&larr;</span>}
                <span>{item.label}</span>
                {item.arrow === "right" && <span aria-hidden="true">&rarr;</span>}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <div className={styles.footSheet} data-tone="light">
        <div className={styles.footGrid}>
          <div className={styles.footBrand}>
            <span className={styles.footLogo}><Image unoptimized src={logo} alt="" /></span>
            <strong>Telkom University Dormitory</strong>
            <p>Asrama Putra dan Putri Telkom University</p>
          </div>
          <nav aria-label="Tautan footer">
            <h2>Jelajahi</h2>
            <ul>{nav.map(({ href, label }) => <li key={href}><Link href={href} prefetch={false}>{label}</Link></li>)}</ul>
          </nav>
          <nav aria-label="Informasi">
            <h2>Informasi</h2>
            <ul>{info.map(({ href, label }) => <li key={href}><Link href={href} prefetch={false}>{label}</Link></li>)}</ul>
          </nav>
        </div>
      </div>
      <p className={styles.footBar} data-tone="dark">
        <span>&copy; {new Date().getFullYear()} Senior Resident Telkom University Dormitory</span>
        <span>Asrama Putra dan Putri</span>
      </p>
    </footer>
  );
}
