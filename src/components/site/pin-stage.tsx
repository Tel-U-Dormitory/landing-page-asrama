"use client";

import { useEffect, useRef } from "react";
import { createFollower } from "./follow";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// Mesin scroll untuk adegan "pinned". Elemen induk berupa bagian tinggi, dan elemen persis setelah penanda ini
// adalah panggung sticky. Mengisi variabel CSS hanya di elemen yang memakainya:
//   --p       progres 0..1 selama panggung menempel, di setiap [data-p]
//             (data-p berisi nomor langkah: cukup berubah saat langkah itu muncul atau pergi)
//   --idx     nomor langkah aktif, di [data-idx]
//   --travel  jarak geser horizontal dalam px (jika ada elemen [data-track])
export function PinStage({ steps = 0 }: { steps?: number }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = marker.current?.parentElement;
    const stage = marker.current?.nextElementSibling as HTMLElement | null;
    if (!host || !stage) return;
    const enabled = window.matchMedia("(prefers-reduced-motion: no-preference)");

    const track = stage.querySelector<HTMLElement>("[data-track]");
    const fine = window.matchMedia("(pointer: fine)");
    let listening = false;
    let top = 0;
    let span = 0;
    let index = 0;
    const last = Math.max(1, steps - 1);
    const targets = [...stage.querySelectorAll<HTMLElement>("[data-p]")].map((element) => {
      const step = element.dataset.p;
      const ranged = step !== undefined && /^\d+$/.test(step);
      return { element, min: ranged ? (Number(step) - 1) / last : 0, max: ranged ? (Number(step) + 1) / last : 1, value: "" };
    });
    const counter = stage.querySelector<HTMLElement>("[data-idx]");

    const measure = () => {
      top = host.getBoundingClientRect().top + window.scrollY;
      span = host.offsetHeight - stage.offsetHeight;
      if (track) host.style.setProperty("--travel", `${Math.max(0, track.scrollWidth - stage.clientWidth)}px`);
    };
    const follower = createFollower({
      read: () => (span > 0 ? clamp((window.scrollY - top) / span) : 0),
      render: (p) => {
        if (!enabled.matches) {
          for (const target of targets) {
            target.element.style.removeProperty("--p");
            target.value = "";
          }
          return;
        }
        for (const target of targets) {
          const value = Math.min(target.max, Math.max(target.min, p)).toFixed(4);
          if (value !== target.value) target.element.style.setProperty("--p", value);
          target.value = value;
        }
        const next = steps ? Math.round(p * (steps - 1)) + 1 : 0;
        if (next !== index) counter?.style.setProperty("--idx", String(next));
        index = next;
      },
      tau: () => (fine.matches ? 70 : 110),
    });
    const onScroll = () => follower.kick();
    const onResize = () => {
      measure();
      onScroll();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !listening) {
          listening = true;
          measure();
          follower.jump();
          window.addEventListener("scroll", onScroll, { passive: true });
          window.addEventListener("resize", onResize);
        } else if (!entry.isIntersecting && listening) {
          listening = false;
          follower.stop();
          follower.jump();
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onResize);
        }
      },
      { rootMargin: "100px 0px" },
    );
    observer.observe(host);
    // Foto dimuat dan diurai sebelum tur masuk layar, supaya tidak tersendat saat pertama muncul.
    const prepare = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        prepare.disconnect();
        for (const photo of stage.querySelectorAll("img")) {
          photo.loading = "eager";
          photo.decode().catch(() => {});
        }
      },
      { rootMargin: "150% 0px" },
    );
    prepare.observe(host);
    // Isi di atasnya bisa bertambah tinggi setelah dimuat, jadi posisi bagian ini diukur ulang.
    const layout = new ResizeObserver(() => { if (listening) onResize(); });
    layout.observe(document.body);
    enabled.addEventListener("change", onResize);
    measure();
    follower.jump();
    document.fonts?.ready.then(measure);

    return () => {
      observer.disconnect();
      prepare.disconnect();
      layout.disconnect();
      enabled.removeEventListener("change", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      follower.stop();
    };
  }, [steps]);

  return <span ref={marker} hidden />;
}
