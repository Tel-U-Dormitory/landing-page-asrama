"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import logo from "@/assets/telkom-dorm.png";
import { aspirationHref, isActive, reportHref, splitActions } from "./nav";
import { FormIcon } from "./form-icon";
import styles from "./site.module.css";

export function SiteHeader({ nav }: { nav: readonly { href: string; label: string }[] }) {
  const pathname = usePathname();
  // Pengaduan disorot terpisah, jadi tidak tampil dua kali di menu.
  const { reports, aspirations, items } = splitActions(nav);
  const reportCurrent = isActive(pathname, reportHref) ? "page" : undefined;
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);

  // Warna header (putih / gelap) mengikuti latar section yang sedang berada di bawahnya.
  useEffect(() => {
    let timer = 0;
    let lastY = window.scrollY;
    headerRef.current?.removeAttribute("data-hidden");
    const probe = () => {
      timer = 0;
      // Sembunyi saat scroll turun supaya tidak menimpa teks; muncul lagi saat scroll naik.
      const y = window.scrollY;
      if (Math.abs(y - lastY) > 6) {
        headerRef.current?.toggleAttribute("data-hidden", y > lastY && y > 160);
        lastY = y;
      }
      const stack = document.elementsFromPoint(window.innerWidth / 2, 36);
      let tone = "dark";
      for (const element of stack) {
        const holder = element.closest<HTMLElement>("[data-tone]");
        if (holder && holder !== document.documentElement) { tone = holder.dataset.tone ?? "dark"; break; }
      }
      if (document.documentElement.dataset.tone !== tone) document.documentElement.dataset.tone = tone;
    };
    // Cukup beberapa kali per detik: mencari latar di bawah header mahal jika dilakukan di setiap frame.
    const schedule = () => { if (!timer) timer = window.setTimeout(probe, 90); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.clearTimeout(timer);
    };
  }, [pathname]);

  useEffect(() => {
    document.documentElement.classList.toggle("menu-lock", open);
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("menu-lock");
    };
  }, [open]);

  return (
    <>
      <header ref={headerRef} className={`${styles.header} ${open ? styles.headerOpen : ""}`}>
        <Link href="/" prefetch={false} className={styles.logoBadge} aria-label="Telkom University Dormitory, ke beranda" onClick={() => setOpen(false)}>
          <Image unoptimized priority src={logo} alt="" className={styles.logo} />
        </Link>
        <div className={styles.headerRight}>
          <Link href="/events" prefetch={false} className={styles.hdrPill} onClick={() => setOpen(false)}>Kegiatan</Link>
          <button
            type="button"
            ref={buttonRef}
            className={styles.burger}
            aria-expanded={open}
            aria-controls="menu-utama"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            onClick={() => setOpen((value) => !value)}
          >
            <span /><span /><span />
          </button>
        </div>
      </header>

      <div id="menu-utama" className={`${styles.menu} ${open ? styles.menuOpen : ""}`} inert={!open} data-lenis-prevent>
        <div className={styles.menuSheet}>
          <nav aria-label="Navigasi utama" className={styles.menuNav}>
            <ul>
              {items.map(({ href, label }, index) => (
                <li key={href} style={{ "--i": index } as CSSProperties}>
                  <Link href={href} prefetch={false} aria-current={isActive(pathname, href) ? "page" : undefined} onClick={() => setOpen(false)}>
                    <span>{label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className={styles.menuBottom}>
            <div className={styles.menuActions}>
            {reports && (
              <Link href={reportHref} prefetch={false} className={styles.menuReport} aria-current={reportCurrent} onClick={() => setOpen(false)}>
                <span className={styles.menuReportIcon} aria-hidden="true">
                  {/* Ikon "megaphone" dari Lucide (lucide-static v1.96.0, lisensi ISC), disalin apa adanya. */}
                  <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
                    <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
                    <path d="M8 6v8" />
                  </svg>
                </span>
                <span className={styles.menuReportText}>
                  <span className={styles.menuReportAsk}>Ada isu sosial di asrama?</span>
                  <span className={styles.menuReportCta}>Laporkan di sini</span>
                </span>
                <span className={styles.menuReportGo} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </span>
              </Link>
            )}
            {aspirations && (
              <Link href={aspirationHref} prefetch={false} className={`${styles.menuReport} ${styles.menuAspiration}`} aria-current={isActive(pathname, aspirationHref) ? "page" : undefined} onClick={() => setOpen(false)}>
                <span className={styles.menuReportIcon}><FormIcon name="message" /></span>
                <span className={styles.menuReportText}>
                  <span className={styles.menuReportAsk}>Punya saran untuk asrama?</span>
                  <span className={styles.menuReportCta}>Kirim aspirasi</span>
                </span>
                <span className={styles.menuReportGo} aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 18 6-6-6-6" />
                  </svg>
                </span>
              </Link>
            )}
            </div>
            <p className={styles.menuFoot}>
              <strong>Telkom University Dormitory</strong>
              Asrama Putra dan Putri Telkom University
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
