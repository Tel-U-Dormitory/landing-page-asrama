"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Highlight, HighlightRegistration } from "@/features/highlights/model";
import { deadlineWib } from "@/features/highlights/parse";
import styles from "./site.module.css";

const LABEL = { INSTAGRAM: "Instagram", TIKTOK: "TikTok" } as const;

// Salinan untuk putaran tanpa ujung tetap bisa diklik mouse dan jari, tetapi disembunyikan dari
// pembaca layar dan dilewati Tab, jadi keyboard hanya bertemu kartu asli.
function HighlightCard({ item, copy = false }: { item: Highlight; copy?: boolean }) {
  const label = LABEL[item.platform];
  return (
    <li className={styles.hlCard} aria-hidden={copy || undefined}>
      <a className={styles.hlLink} href={item.url} target="_blank" rel="noopener noreferrer" tabIndex={copy ? -1 : undefined}>
        <span className={styles.hlMedia}>
          {item.thumbnail && <Image unoptimized src={item.thumbnail.url} alt={item.thumbnail.alt} fill sizes="(max-width: 48rem) 70vw, 19rem" />}
          <span className={styles.hlBadge}>{label}</span>
          {item.video && (
            <span className={styles.hlPlayIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" /></svg>
            </span>
          )}
        </span>
        <span className={styles.hlCaption}>{item.title}</span>
        <span className={styles.visuallyHidden}>{item.video ? " (video" : " ("}, buka di tab baru)</span>
      </a>
    </li>
  );
}

type Extent = { left: number; right: number };

// Lebar kartu yang terlihat setelah diputar: sisi luar mendekat (lebih lebar), sisi dalam menjauh.
function extent(width: number, o: number, tilt: number, grow: number, perspective: number): Extent {
  const a = Math.abs(o);
  const half = (width / 2) * (1 + a * grow);
  const angle = (a * tilt * Math.PI) / 180;
  const x = half * Math.cos(angle);
  const z = half * Math.sin(angle);
  const near = (x * perspective) / (perspective - z);
  const far = (x * perspective) / (perspective + z);
  return o >= 0 ? { left: far, right: near } : { left: near, right: far };
}

// Geser tiap kartu supaya jarak yang terlihat antarkartu sama dengan gap, dihitung dari kartu jangkar.
function shiftsFrom(anchor: number, centers: number[], extents: Extent[], gap: number) {
  const x = [...centers];
  for (let i = anchor + 1; i < x.length; i++) x[i] = x[i - 1] + extents[i - 1].right + gap + extents[i].left;
  for (let i = anchor - 1; i >= 0; i--) x[i] = x[i + 1] - extents[i + 1].left - gap - extents[i].right;
  return x.map((value, i) => value - centers[i]);
}

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const HOVER_DELAY = 250;

// Posisi gulir yang menaruh kartu tepat di tengah track.
const cardCenter = (el: HTMLElement, card: HTMLElement) => card.offsetLeft + card.offsetWidth / 2 - el.clientWidth / 2;
const currentIndex = (el: HTMLElement, cards: HTMLElement[]) => cards.reduce((best, card, index) =>
  Math.abs(cardCenter(el, card) - el.scrollLeft) < Math.abs(cardCenter(el, cards[best]) - el.scrollLeft) ? index : best, 0);

// Easing cubic-bezier untuk geseran, sama dengan --ease di CSS. Nilai x dicari dengan bisection.
function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const curve = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0, hi = 1, t = x;
    for (let i = 0; i < 24; i++) {
      t = (lo + hi) / 2;
      if (curve(x1, x2, t) < x) lo = t; else hi = t;
    }
    return curve(y1, y2, t);
  };
}
const EASE = cubicBezier(0.22, 1, 0.36, 1);
const SLIDE_MS = 600;

// Geseran sendiri, karena scroll "smooth" bawaan browser tidak bisa diatur durasi dan easing-nya.
// Scroll-snap dimatikan selama animasi supaya tidak menarik posisi antara; posisi akhir selalu titik snap.
const slides = new WeakMap<HTMLElement, number>();
const isSliding = (el: HTMLElement) => slides.has(el);
function stopSlide(el: HTMLElement) {
  const frame = slides.get(el);
  if (frame) cancelAnimationFrame(frame);
  slides.delete(el);
  el.style.removeProperty("scroll-snap-type");
}
function slideTo(el: HTMLElement, card: HTMLElement, onEnd?: () => void) {
  stopSlide(el);
  const to = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, cardCenter(el, card)));
  const from = el.scrollLeft;
  if (calm() || Math.abs(to - from) < 1) {
    el.scrollLeft = to;
    onEnd?.();
    return;
  }
  el.style.scrollSnapType = "none";
  const start = performance.now();
  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / SLIDE_MS);
    el.scrollLeft = from + (to - from) * EASE(progress);
    if (progress < 1) slides.set(el, requestAnimationFrame(step));
    else { stopSlide(el); onEnd?.(); }
  };
  slides.set(el, requestAnimationFrame(step));
}

// Carousel cekung tanpa library: geser memakai scroll-snap bawaan browser, jadi di HP miringnya
// mengikuti jari dan berhenti pas di tengah. Saat digulir, tiap kartu diberi --r (putaran), --s (skala),
// dan --x (geser) dari jaraknya ke tengah. Besar efek dibaca dari --tilt, --grow, dan --persp di CSS;
// --tilt dan --grow bernilai 0 bila pengguna memilih kurangi gerakan.
//
// Mulai LOOP_MIN konten carousel berputar tanpa ujung: kartu disusun SETS kali dan yang asli di set tengah.
// Setiap kali gerak berhenti, posisi gulir dipindah diam-diam sejauh kelipatan satu set ke salinan yang sama
// di set tengah. Lebar dan jarak kartu seragam, jadi tampilan sebelum dan sesudahnya identik dan kiri-kanan
// selalu terisi. Salinan di kiri-kanan cukup panjang untuk sekali geser jauh dengan jari atau trackpad.
const LOOP_MIN = 5;
const SETS = 5;
const MIDDLE = Math.floor(SETS / 2);

function useCurvedTrack(count: number, loop: boolean) {
  const track = useRef<HTMLUListElement>(null);
  const recenterRef = useRef(() => {});
  const [edge, setEdge] = useState({ start: !loop, end: false });
  const [active, setActive] = useState(0);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const cards = Array.from(el.children) as HTMLElement[];
      const style = getComputedStyle(el);
      const tilt = parseFloat(style.getPropertyValue("--tilt")) || 0;
      const grow = parseFloat(style.getPropertyValue("--grow")) || 0;
      const perspective = parseFloat(style.getPropertyValue("--persp")) || 1100;
      const gap = parseFloat(style.columnGap) || 0;
      const mid = el.scrollLeft + el.clientWidth / 2;
      const centers = cards.map((card) => card.offsetLeft + card.offsetWidth / 2);
      const offsets = cards.map((card, i) => Math.max(-2.5, Math.min(2.5, (centers[i] - mid) / card.offsetWidth)));
      const extents = cards.map((card, i) => extent(card.offsetWidth, offsets[i], tilt, grow, perspective));
      // Jangkar dibaurkan antara dua kartu di kiri-kanan tengah, supaya geseran tidak melompat saat digulir.
      const right = centers.findIndex((center) => center >= mid);
      let shifts: number[];
      if (right <= 0) shifts = shiftsFrom(right === 0 ? 0 : cards.length - 1, centers, extents, gap);
      else {
        const t = (mid - centers[right - 1]) / (centers[right] - centers[right - 1]);
        const a = shiftsFrom(right - 1, centers, extents, gap);
        const b = shiftsFrom(right, centers, extents, gap);
        shifts = a.map((value, i) => value * (1 - t) + b[i] * t);
      }
      cards.forEach((card, i) => {
        card.style.setProperty("--x", `${shifts[i].toFixed(2)}px`);
        card.style.setProperty("--r", `${(-offsets[i] * tilt).toFixed(3)}deg`);
        card.style.setProperty("--s", (1 + Math.abs(offsets[i]) * grow).toFixed(4));
      });
      const start = !loop && el.scrollLeft < 4;
      const end = !loop && el.scrollLeft + el.clientWidth > el.scrollWidth - 4;
      setEdge((prev) => prev.start === start && prev.end === end ? prev : { start, end });
      // Titik penanda mengikuti kartu yang paling dekat ke tengah, termasuk saat masih digeser.
      const nearest = centers.reduce((best, center, i) => Math.abs(center - mid) < Math.abs(centers[best] - mid) ? i : best, 0);
      setActive(count > 0 ? nearest % count : 0);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };

    // Desktop: kartu di bawah mouse diberi data-lift (CSS mengangkatnya dalam 250 ms). Bila itu kartu
    // samping dan mouse bertahan HOVER_DELAY, kartu bergeser ke tengah. Selama bergeser hover lain diabaikan
    // supaya gerak tidak loncat; sesudahnya terkunci sampai mouse benar-benar bergerak, karena kartu yang
    // lewat di bawah kursor diam juga memicu hover. data-lift ada di <li> tetapi yang naik hanya isinya,
    // jadi area hover tidak ikut berpindah.
    const fineHover = window.matchMedia("(hover: hover) and (pointer: fine)");
    let timer = 0;
    let pending: HTMLElement | null = null;
    let lockedAt: { x: number; y: number } | null = null;
    let lifted: HTMLElement | null = null;
    const lift = (card: HTMLElement | null) => {
      if (lifted === card) return;
      lifted?.removeAttribute("data-lift");
      lifted = card;
      card?.setAttribute("data-lift", "");
    };
    const cancel = () => { window.clearTimeout(timer); timer = 0; pending = null; };
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !fineHover.matches || calm()) return;
      if (lockedAt) {
        if (Math.hypot(event.clientX - lockedAt.x, event.clientY - lockedAt.y) < 4) return;
        lockedAt = null;
      }
      if (isSliding(el)) return;
      const hit = (event.target as Element).closest("li");
      const card = hit instanceof HTMLElement && hit.parentElement === el ? hit : null;
      lift(card);
      const cards = Array.from(el.children) as HTMLElement[];
      if (!card || cards.indexOf(card) === currentIndex(el, cards)) {
        cancel();
        return;
      }
      if (card === pending) return;
      cancel();
      pending = card;
      const { clientX, clientY } = event;
      timer = window.setTimeout(() => {
        const target = pending;
        pending = null;
        timer = 0;
        if (!target) return;
        lockedAt = { x: clientX, y: clientY };
        slideTo(el, target, () => { recenter(); lift(null); });
      }, HOVER_DELAY);
    };
    const onPointerLeave = () => {
      cancel();
      if (!isSliding(el)) lift(null);
    };

    // Pindah diam-diam ke set tengah. Kartu yang sedang terangkat atau menunggu hover ikut pindah ke
    // kembarannya; angkatnya dipasang tanpa transisi supaya tidak terlihat turun lalu naik.
    const recenter = () => {
      if (!loop || count === 0) return;
      const cards = Array.from(el.children) as HTMLElement[];
      const shift = (MIDDLE - Math.floor(currentIndex(el, cards) / count)) * count;
      if (shift === 0) return;
      const step = parseFloat(getComputedStyle(cards[0]).width) + (parseFloat(getComputedStyle(el).columnGap) || 0);
      el.scrollLeft += shift * step;
      const twin = (card: HTMLElement) => cards[cards.indexOf(card) + shift] ?? null;
      if (pending) pending = twin(pending);
      if (lifted) {
        const from = lifted;
        const to = twin(from);
        for (const card of [from, to]) card?.setAttribute("data-instant", "");
        lift(to);
        for (const card of [from, to]) {
          if (!card) continue;
          void getComputedStyle(card, "::before").opacity;
          void getComputedStyle(card.firstElementChild ?? card).transform;
          card.removeAttribute("data-instant");
        }
      }
      update();
    };
    recenterRef.current = recenter;
    let settleTimer = 0;
    let touching = false;
    const settle = () => {
      window.clearTimeout(settleTimer);
      settleTimer = 0;
      if (!touching && !isSliding(el)) recenter();
    };
    const onScroll = () => {
      schedule();
      if (!loop) return;
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(settle, 150);
    };

    // Roda, trackpad, atau sentuhan pengguna mengambil alih dari animasi.
    const interrupt = () => { if (isSliding(el)) { stopSlide(el); lift(null); } };
    const onTouchStart = () => { touching = true; interrupt(); };
    const onTouchEnd = () => { touching = false; };

    // Berputar: mulai dari konten pertama, salinan konten terakhir sudah di kirinya.
    // Biasa: mulai dari kartu tengah supaya lengkungan terlihat di kedua sisi.
    const first = el.children[loop ? MIDDLE * count : Math.floor(el.children.length / 2)] as HTMLElement | undefined;
    if (first) el.scrollLeft = cardCenter(el, first);
    update();
    el.addEventListener("scroll", onScroll, { passive: true });
    el.addEventListener("scrollend", settle);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerleave", onPointerLeave);
    el.addEventListener("wheel", interrupt, { passive: true });
    el.addEventListener("pointerdown", interrupt);
    el.addEventListener("touchstart", onTouchStart, { passive: true });
    el.addEventListener("touchend", onTouchEnd, { passive: true });
    el.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
      cancel();
      stopSlide(el);
      lift(null);
      recenterRef.current = () => {};
      el.removeEventListener("scroll", onScroll);
      el.removeEventListener("scrollend", settle);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("wheel", interrupt);
      el.removeEventListener("pointerdown", interrupt);
      el.removeEventListener("touchstart", onTouchStart);
      el.removeEventListener("touchend", onTouchEnd);
      el.removeEventListener("touchcancel", onTouchEnd);
      window.removeEventListener("resize", schedule);
    };
  }, [count, loop]);

  const move = (direction: -1 | 1) => {
    const el = track.current;
    if (!el) return;
    // Pindah dulu ke set tengah (tak terlihat), lalu hitung kartu tujuan dari kartu yang paling dekat
    // ke tengah dan geser tepat ke tengahnya. Ditekan lagi saat masih bergeser: lanjut dari posisi
    // sekarang, jadi tidak loncat dan tidak berputar balik.
    recenterRef.current();
    const cards = Array.from(el.children) as HTMLElement[];
    const target = cards[Math.max(0, Math.min(cards.length - 1, currentIndex(el, cards) + direction))];
    if (target) slideTo(el, target, () => recenterRef.current());
  };

  // Loncat ke konten tertentu lewat titik penanda. Saat berputar, dipilih salinan yang paling dekat,
  // jadi geserannya selalu lewat jalan terpendek.
  const goTo = (index: number) => {
    const el = track.current;
    if (!el || count === 0) return;
    recenterRef.current();
    const cards = Array.from(el.children) as HTMLElement[];
    const current = currentIndex(el, cards);
    let target = -1;
    cards.forEach((_, i) => {
      if (i % count === index && (target < 0 || Math.abs(i - current) < Math.abs(target - current))) target = i;
    });
    if (target >= 0) slideTo(el, cards[target], () => recenterRef.current());
  };

  return { track, edge, active, move, goTo };
}

// Kartu pendaftaran: tampil sendiri walau belum ada postingan. Batas waktu ditulis dalam WIB.
// Setelah batasnya lewat kartu masih tampil sehari, tanpa tombol daftar.
function SignupCard({ registration }: { registration: HighlightRegistration }) {
  const { title, description, poster, url, closesAt, closed } = registration;
  return (
    <aside className={styles.hlSignup} aria-labelledby="sorotan-daftar">
      {poster && (
        <div className={styles.hlPoster}>
          <Image unoptimized src={poster.url} alt={poster.alt} fill sizes="(max-width: 48rem) 80vw, 14rem" />
        </div>
      )}
      <div className={styles.hlSignupText}>
        <span className={styles.hlKicker}>{closed ? "Pendaftaran sudah ditutup" : "Pendaftaran dibuka"}</span>
        <h3 id="sorotan-daftar">{title}</h3>
        {description && <p>{description}</p>}
        <p className={styles.hlDeadline}>{closed ? "Ditutup" : "Daftar sampai"} <time dateTime={closesAt}>{deadlineWib(closesAt)}</time></p>
      </div>
      {!closed && (
        <div className={styles.hlSignupAction}>
          <a className={styles.btn3d} href={url} target="_blank" rel="noopener noreferrer" aria-describedby="sorotan-daftar-ket">
            Daftar {title}
          </a>
          <p id="sorotan-daftar-ket" className={styles.hlExternal}>Form eksternal, terbuka di tab baru.</p>
        </div>
      )}
    </aside>
  );
}

export function HighlightsSection({ items, registration }: { items: readonly Highlight[]; registration: HighlightRegistration | null }) {
  const loop = items.length >= LOOP_MIN;
  const { track, edge, active, move, goTo } = useCurvedTrack(items.length, loop);
  const sets = loop ? SETS : 1;
  const middle = loop ? MIDDLE : 0;
  const hasItems = items.length > 0;
  return (
    <section className={styles.hlSection} aria-labelledby="sorotan">
      <div className={`${styles.container} ${styles.sectionHead}`}>
        <h2 id="sorotan">Sorotan</h2>
        {hasItems && (
          <div className={styles.hlNav}>
            <button type="button" onClick={() => move(-1)} disabled={edge.start} aria-label="Sorotan sebelumnya">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
            <button type="button" onClick={() => move(1)} disabled={edge.end} aria-label="Sorotan berikutnya">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          </div>
        )}
      </div>
      {hasItems && (
        <ul ref={track} className={loop ? `${styles.hlTrack} ${styles.hlLoop}` : styles.hlTrack} aria-label="Postingan Instagram dan TikTok">
          {Array.from({ length: sets }, (_, set) => items.map((item) => (
            <HighlightCard key={`${set}-${item.id}`} item={item} copy={set !== middle} />
          )))}
        </ul>
      )}
      {items.length > 1 && (
        <div className={styles.hlDots} role="group" aria-label="Pilih sorotan">
          {items.map((item, i) => (
            <button key={item.id} type="button" onClick={() => goTo(i)} aria-current={i === active || undefined} aria-label={`Sorotan ${i + 1} dari ${items.length}: ${item.title}`} />
          ))}
        </div>
      )}
      {registration && (
        <div className={styles.container}>
          <SignupCard registration={registration} />
        </div>
      )}
    </section>
  );
}
