"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { buildScenePhotos } from "@/features/site-content/photo-helpers";
import type { Photo } from "@/features/site-content/story";
import { approach, createFollower } from "./follow";
import btn from "./site.module.css";
import styles from "./scenes.module.css";

const vars = (values: Record<string, string | number>) => values as CSSProperties;

type Obj = { k: "photo" | "coin" | "die" | "polaroid" | "sticker"; v?: "star" | "bolt" | "heart" | "hai"; x: number; y: number; s: number; d: number; r: number; p?: number; ar?: number; hm?: boolean };

// x,y: posisi dari tengah layar (% lebar, % tinggi). s: ukuran (vw). d: kedalaman (semakin besar semakin cepat melintas). r: kemiringan.
const objects: Obj[][] = [
  [
    { k: "polaroid", p: 5, x: -32, y: 33, s: 11, d: 1, r: -7, ar: 0.82 },
    { k: "polaroid", p: 0, x: 31, y: 31, s: 15, d: 1.3, r: 6, ar: 1.02 },
    { k: "sticker", v: "star", x: -36, y: -27, s: 6.5, d: 1.1, r: -12 },
    { k: "sticker", v: "bolt", x: 37, y: -29, s: 5, d: 0.9, r: 14 },
    { k: "sticker", v: "hai", x: -42, y: 5, s: 9, d: 1.2, r: -9, hm: true },
    { k: "sticker", v: "heart", x: 42, y: 4, s: 5.5, d: 1, r: 11 },
    { k: "sticker", v: "star", x: 9, y: -41, s: 3.2, d: 0.7, r: 24, hm: true },
  ],
  [
    { k: "coin", x: -38, y: -22, s: 2.6, d: 0.7, r: 0 },
    { k: "coin", x: 36, y: -26, s: 3, d: 0.9, r: 14 },
    { k: "coin", x: -24, y: 31, s: 3.6, d: 1.2, r: -8 },
    { k: "coin", x: 30, y: 33, s: 2.4, d: 0.8, r: 22 },
    { k: "coin", x: 0, y: -41, s: 2, d: 0.6, r: 0 },
    { k: "coin", x: 44, y: 5, s: 4.4, d: 1.4, r: -16 },
    { k: "die", x: -43, y: 3, s: 5, d: 1.1, r: 18, hm: true },
  ],
  [
    { k: "photo", p: 2, x: -32, y: -25, s: 16, d: 1.25, r: -4, ar: 1.45 },
    { k: "photo", p: 6, x: 33, y: -33, s: 13, d: 1, r: 5, ar: 1.3 },
    { k: "photo", p: 4, x: -40, y: 22, s: 12, d: 0.9, r: 6, ar: 0.85 },
    { k: "photo", p: 3, x: 31, y: 21, s: 18, d: 1.4, r: -6, ar: 1.5 },
    { k: "photo", p: 7, x: 2, y: 41, s: 11, d: 0.8, r: 3, ar: 1.4 },
    { k: "photo", p: 1, x: -8, y: -42, s: 9, d: 0.7, r: -3, ar: 1.3, hm: true },
    { k: "die", x: -16, y: -33, s: 4.2, d: 1, r: 20 },
    { k: "coin", x: 12, y: -23, s: 2.4, d: 0.9, r: 10 },
    { k: "coin", x: -22, y: 35, s: 3, d: 1.1, r: -20 },
    { k: "coin", x: 42, y: 2, s: 3.6, d: 1.3, r: 0 },
    { k: "coin", x: -44, y: -4, s: 2.6, d: 0.8, r: 15 },
  ],
  [
    { k: "photo", p: 0, x: -36, y: -30, s: 15, d: 1.1, r: -6, ar: 1.4 },
    { k: "photo", p: 5, x: 37, y: 27, s: 12, d: 1.3, r: 7, ar: 0.8 },
    { k: "die", x: 40, y: -30, s: 8, d: 1.4, r: 25 },
    { k: "die", x: -38, y: 31, s: 6.5, d: 1.2, r: -20 },
    { k: "coin", x: 0, y: -40, s: 2.4, d: 0.7, r: 0 },
    { k: "coin", x: 14, y: 36, s: 3.2, d: 1, r: 12 },
    { k: "coin", x: -44, y: 4, s: 3.8, d: 1.3, r: -8 },
    { k: "coin", x: 45, y: 0, s: 2.8, d: 0.9, r: 20 },
  ],
];

const stickers = {
  star: { fill: "#ffc93c", d: "M50 5 L62 37 L96 38 L69 59 L79 93 L50 73 L21 93 L31 59 L4 38 L38 37 Z" },
  bolt: { fill: "#2b060c", d: "M58 4 L16 58 L45 58 L36 96 L84 38 L55 38 Z" },
  heart: { fill: "#e1112b", d: "M50 88 C10 58 6 30 28 20 C40 15 50 24 50 32 C50 24 60 15 72 20 C94 30 90 58 50 88 Z" },
  hai: { fill: "#ffc6cf", d: "M8 14 Q8 6 16 6 H84 Q92 6 92 14 V56 Q92 64 84 64 H52 L34 90 L36 64 H16 Q8 64 8 56 Z" },
};

function Sticker({ v }: { v: keyof typeof stickers }) {
  const item = stickers[v];
  return (
    <svg viewBox="0 0 100 100" className={styles.stk} aria-hidden="true">
      <g transform="translate(5 6)"><path d={item.d} fill="#2b060c" stroke="#2b060c" strokeWidth="11" strokeLinejoin="round" /></g>
      <path d={item.d} fill="#fbf7ee" stroke="#fbf7ee" strokeWidth="11" strokeLinejoin="round" />
      <path d={item.d} fill={item.fill} />
      {v === "hai" && <text x="50" y="47" textAnchor="middle" className={styles.stkText}>HAI!</text>}
    </svg>
  );
}

function Floater({ o, i, photos }: { o: Obj; i: number; photos: ReadonlyArray<Photo | undefined> }) {
  const photo = o.p !== undefined ? photos[o.p] : undefined;
  if ((o.k === "polaroid" || o.k === "photo") && !photo) return null;
  return (
    <span
      className={`${styles.o} ${styles[o.k]}`}
      data-o=""
      data-extra={i % 2 ? "" : undefined}
      data-x={o.x} data-y={o.y} data-d={o.d} data-r={o.r}
      data-hm={o.hm ? "" : undefined}
      // Posisi awal sebelum skrip berjalan, supaya objek tidak menumpuk di tengah judul.
      style={{ ...vars({ "--w": o.s, "--ar": o.ar ?? 1, "--i": i, "--bt": `${5 + (i % 4)}s` }), transform: `translate(${o.x}vw, ${o.y}svh) translate(-50%, -50%) rotate(${o.r}deg)` }}
    >
      <span className={styles.oIn}>
        {o.k === "polaroid" && photo ? (
          <>
            <span className={styles.polImg}>
              <Image unoptimized src={photo.src} alt="" fill sizes="(max-width: 48rem) 40vw, 18vw" style={{ objectPosition: photo.focus }} />
            </span>
            <span className={styles.tape} />
          </>
        ) : o.k === "photo" && photo ? (
          <Image unoptimized src={photo.src} alt="" fill sizes="(max-width: 48rem) 40vw, 18vw" style={{ objectPosition: photo.focus }} />
        ) : o.k === "sticker" && o.v ? <Sticker v={o.v} /> : <span className={styles.face} />}
      </span>
    </span>
  );
}

function Highlight({ pill, href, word }: { pill: string; href: string; word: string }) {
  return (
    <span className={styles.hl} data-hl="pill">
      <Link href={href} prefetch={false} className={styles.hlPill}>{pill}</Link>
      <span className={styles.hlWord} role="img" aria-label={word}>
        {word.split("").map((letter, index) => <span key={index} className={styles.hlLetter} style={vars({ "--k": index })} aria-hidden="true">{letter}</span>)}
      </span>
    </span>
  );
}

const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smooth = (a: number, b: number, value: number) => { const t = clamp((value - a) / (b - a)); return t * t * (3 - 2 * t); };
// skala kamera: kecil -> normal (ditahan supaya terbaca), lalu melewati layar saat teks memudar
const grow = (u: number) => 0.55 + 0.45 * smooth(-0.05, 0.28, u) + 0.08 * smooth(0.28, 0.75, u);
const pass = (u: number) => Math.pow(2.4, smooth(0.72, 1, u));
const T0 = 0.31; // adegan pertama sudah berukuran normal saat halaman dibuka
const N = 4;

export function HomeScenes({ aerial = [], closeUps = [] }: { aerial?: readonly Photo[]; closeUps?: readonly Photo[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const scenePhotos = buildScenePhotos(aerial, closeUps);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reduce.matches) return;

    const stage = section.querySelector<HTMLElement>("[data-stage]")!;
    // Perangkat lemah atau mode hemat data: judul hanya memudar, tanpa zoom dan objek melayang.
    const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    const lite = Boolean(device.connection?.saveData) || (device.hardwareConcurrency <= 4 && (device.deviceMemory ?? 4) <= 4);
    if (lite) section.dataset.lite = "";
    const scenes = [...section.querySelectorAll<HTMLElement>("[data-scene]")].map((el) => ({
      el,
      fit: 1,
      height: 0,
      live: el.style.visibility === "visible",
      text: el.querySelector<HTMLElement>("[data-text]")!,
      lines: [...el.querySelectorAll<HTMLElement>("[data-text] > * > span")],
      hl: el.querySelector<HTMLElement>("[data-hl]"),
      objs: [...el.querySelectorAll<HTMLElement>("[data-o]")].map((node) => ({
        node, x: +node.dataset.x!, y: +node.dataset.y!, d: +node.dataset.d!, r: +node.dataset.r!, half: 0,
        hidden: node.dataset.hm !== undefined || node.dataset.extra !== undefined, // disembunyikan CSS di HP
      })),
    }));
    const overlays = [...section.querySelectorAll<HTMLElement>("[data-overlay]")];
    const bgs = [...section.querySelectorAll<HTMLElement>("[data-bg]")];
    const skip = section.querySelector<HTMLElement>("[data-skip]");
    const small = window.matchMedia("(max-width: 48rem)");
    const fine = window.matchMedia("(pointer: fine)");
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    let W = 0;
    let H = 0;
    let top = 0;
    let span = 0;

    // Semua ukuran hanya dibaca saat layar atau font berubah, bukan di setiap frame scroll.
    // Tinggi diambil dari panggung (svh), jadi tidak melompat saat bilah alamat HP muncul atau hilang.
    const measure = () => {
      H = stage.clientHeight;
      W = stage.clientWidth;
      top = section.getBoundingClientRect().top + window.scrollY;
      span = section.offsetHeight - H;
      const tall = H < 500 ? 0.62 : 0.7; // layar pendek (HP lanskap) menyisakan ruang untuk header
      for (const scene of scenes) {
        scene.height = scene.text.offsetHeight;
        for (const o of scene.objs) {
          const tilt = (Math.abs(o.r) * Math.PI) / 180;
          o.half = (o.node.offsetHeight * Math.cos(tilt) + o.node.offsetWidth * Math.sin(tilt)) / 2;
        }
        // teks tidak boleh lebih lebar/tinggi dari layar, supaya tidak pernah terpotong
        scene.fit = Math.min((W * 0.94) / Math.max(1, ...scene.lines.map((line) => line.offsetWidth)), (H * tall) / Math.max(1, scene.height));
      }
    };

    const read = () => (span > 0 ? clamp((window.scrollY - top) / span) : 0) * (N - T0);
    const render = (P: number, dt: number) => {
      const xm = small.matches ? 0.8 : 1;
      pointer.x = approach(pointer.x, pointer.tx, dt, 200, 0.002);
      pointer.y = approach(pointer.y, pointer.ty, dt, 200, 0.002);

      const local = (k: number) => P - (k - T0);
      scenes.forEach((scene, k) => {
        const u = local(k);
        const live = u > -0.14 && u < 1.04;
        if (live !== scene.live) { scene.el.style.visibility = live ? "visible" : "hidden"; scene.live = live; }
        scene.el.toggleAttribute("data-live", live);
        if (!live) return;

        const zoom = lite ? 1 : pass(u);
        const scale = lite ? 1 : grow(u) * zoom;
        const enter = k === 0 ? 1 : clamp((u + 0.12) / 0.1);
        const fade = 1 - smooth(0.82, 0.96, u);
        const exit = (1 - 0.45 * smooth(0.72, 0.86, u)) * fade;
        // Judul dibatasi lebar layar selama dibaca, lalu ikut melewati kamera sambil memudar.
        const textScale = Math.min(scale / zoom, scene.fit) * zoom;
        scene.text.style.transform = `scale(${textScale.toFixed(4)})`;
        scene.text.style.opacity = (enter * exit).toFixed(3);

        if (scene.hl) {
          const state = u < 0.12 ? "pill" : u < 0.17 ? "block" : "word";
          if (scene.hl.dataset.hl !== state) scene.hl.dataset.hl = state;
        }
        for (const o of lite ? [] : scene.objs) {
          if (small.matches && o.hidden) continue;
          const z = Math.pow(scale, o.d);
          const px = ((o.x * W) / 100) * xm * z + pointer.x * 18 * o.d;
          let py = ((o.y * H) / 100) * z + pointer.y * 12 * o.d;
          // Objek di atas/bawah judul tidak pernah menutupi judul (titik tumpu skala teks ada di 56% tingginya).
          if (Math.abs(o.y) >= 20) {
            const middle = -0.06 * scene.height * (textScale - 1);
            const clear = (scene.height * textScale) / 2 + o.half * z + H * 0.015;
            py = o.y < 0 ? Math.min(py, middle - clear) : Math.max(py, middle + clear);
          }
          o.node.style.transform = `translate3d(${px.toFixed(1)}px,${py.toFixed(1)}px,0) translate(-50%,-50%) rotate(${o.r}deg) scale(${z.toFixed(3)})`;
          o.node.style.opacity = (enter * fade).toFixed(3);
        }
      });

      overlays.forEach((overlay) => {
        const k = +overlay.dataset.overlay!;
        const fill = smooth(0.78, 0.95, local(k));
        const clear = k + 1 < N ? 1 - smooth(0, 0.14, local(k + 1)) : 1;
        const value = fill * clear;
        overlay.style.opacity = value.toFixed(3);
        overlay.style.visibility = value > 0.001 ? "visible" : "hidden";
      });
      bgs.forEach((bg) => { bg.style.opacity = smooth(0, 0.12, local(+bg.dataset.bg!)).toFixed(3); });

      const u3 = local(3);
      const tone = u3 > 0.06 && u3 < 0.8 ? "light" : "dark";
      if (stage.dataset.tone !== tone) stage.dataset.tone = tone;
      if (skip) skip.style.visibility = P < N - T0 - 0.3 ? "visible" : "hidden";

      return pointer.x !== pointer.tx || pointer.y !== pointer.ty;
    };
    // Di desktop guliran sudah dihaluskan Lenis, jadi jeda susulannya lebih pendek.
    const follower = createFollower({ read, render, tau: () => (fine.matches ? 70 : 110) });
    let onScreen = true;
    const schedule = () => { if (onScreen) follower.kick(); };
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (!onScreen) follower.stop();
      follower.jump();
    });
    const move = (event: PointerEvent) => {
      if (!fine.matches) return;
      pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2;
      schedule();
    };

    const resize = () => { measure(); schedule(); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    measure();
    follower.jump();
    observer.observe(section);
    document.fonts?.ready.then(resize);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      observer.disconnect();
      follower.stop();
    };
  }, []);

  const scene = (k: number, className: string, children: ReactNode, extra?: ReactNode) => (
    <div
      key={k}
      className={`${styles.scene} ${styles[className]}`}
      data-scene={k}
      style={{ ...vars({ "--k": k }), visibility: k === 0 ? "visible" : "hidden" }}
    >
      <div className={styles.objs} aria-hidden="true">{objects[k].map((o, i) => <Floater key={i} o={o} i={i + k * 3} photos={scenePhotos} />)}</div>
      <div className={styles.textWrap} data-text style={k === 0 ? undefined : { transform: "scale(.55)", opacity: 0 }}>{children}</div>
      {extra}
    </div>
  );

  return (
    <section ref={sectionRef} className={styles.scenes} data-tone="dark" style={vars({ "--n": N })}>
      <div className={styles.stage} data-stage data-tone="dark">
        <div className={`${styles.bg} ${styles.bg0}`} />
        <div className={`${styles.bg} ${styles.bg2}`} data-bg="2" />
        <div className={`${styles.bg} ${styles.bg3}`} data-bg="3" />

        {scene(0, "s0", (
          <h1 className={styles.stmt} style={vars({ "--ch": 19 })}>
            <span className={styles.l1}>Telkom University</span>
            <span className={styles.l2}>
              <span className={styles.scrib}>
                Dormitory
                <svg className={styles.scribLine} viewBox="0 0 320 20" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M4 13 C 50 3, 92 19, 144 9 S 244 5, 316 12" fill="none" stroke="#ffc6cf" strokeWidth="7" strokeLinecap="round" />
                </svg>
              </span>
            </span>
          </h1>
        ))}
        {scene(1, "s1", (
          <h2 className={styles.stmt} style={vars({ "--ch": 14 })}>
            <span className={styles.line}>Di asrama ada</span>
            <span className={styles.line}><Highlight pill="Tentang" href="/asrama" word="KITA" /> yang saling</span>
            <span className={styles.line}>mendukung</span>
          </h2>
        ), <Link href="/asrama" prefetch={false} className={`${btn.btn3d} ${styles.sceneCta}`}>Tentang asrama</Link>)}
        {scene(2, "s2", (
          <h2 className={styles.stmt} style={vars({ "--ch": 18 })}>
            <span className={styles.line}>Setiap gedung</span>
            <span className={styles.line}>punya <Highlight pill="Senior Resident" href="/senior-resident" word="PENDAMPING" /></span>
            <span className={styles.line}>yang siap membantu</span>
          </h2>
        ), <Link href="/senior-resident" prefetch={false} className={`${btn.btn3d} ${styles.sceneCta}`}>Senior Resident</Link>)}
        {scene(3, "s3", (
          <h2 className={styles.stmt} style={vars({ "--ch": 15 })}>
            <span className={styles.line}>Ada cerita baru</span>
            <span className={styles.line}>di setiap</span>
            <span className={styles.line}><Highlight pill="Lihat kegiatan" href="/events" word="KEGIATAN" /></span>
          </h2>
        ), <Link href="/events" prefetch={false} className={`${btn.btn3d} ${btn.btn3dRed} ${styles.sceneCta}`}>Lihat kegiatan</Link>)}

        <a className={styles.skip} data-skip href="#kabar">Lewati animasi</a>

        {[1, 2, 3].map((k) => <div key={k} className={styles.overlay} data-overlay={k} style={vars({ "--k": k })} aria-hidden="true" />)}
      </div>
    </section>
  );
}
