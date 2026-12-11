"use client";

import { useEffect, useRef } from "react";

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// Mesin scroll untuk adegan "pinned". Elemen induk berupa bagian tinggi, dan elemen persis setelah penanda ini
// adalah panggung sticky. Mengisi variabel CSS di induk:
//   --p       progres 0..1 selama panggung menempel
//   --idx     nomor langkah aktif (jika steps diisi)
//   --travel  jarak geser horizontal dalam px (jika ada elemen [data-track])
export function PinStage({ steps = 0 }: { steps?: number }) {
  const marker = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const host = marker.current?.parentElement;
    const stage = marker.current?.nextElementSibling as HTMLElement | null;
    if (!host || !stage) return;
    const enabled = window.matchMedia("(prefers-reduced-motion: no-preference)");

    const track = stage.querySelector<HTMLElement>("[data-track]");
    let frame = 0;
    let listening = false;

    const measure = () => {
      if (track) host.style.setProperty("--travel", `${Math.max(0, track.scrollWidth - stage.clientWidth)}px`);
    };
    const update = () => {
      frame = 0;
      if (!enabled.matches) {
        host.style.removeProperty("--p");
        return;
      }
      const rect = host.getBoundingClientRect();
      const span = rect.height - stage.offsetHeight;
      const p = span > 0 ? clamp(-rect.top / span) : 0;
      host.style.setProperty("--p", p.toFixed(4));
      if (steps) host.style.setProperty("--idx", String(Math.round(p * (steps - 1)) + 1));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      measure();
      onScroll();
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !listening) {
          listening = true;
          measure();
          update();
          window.addEventListener("scroll", onScroll, { passive: true });
          window.addEventListener("resize", onResize);
        } else if (!entry.isIntersecting && listening) {
          listening = false;
          window.removeEventListener("scroll", onScroll);
          window.removeEventListener("resize", onResize);
        }
      },
      { rootMargin: "100px 0px" },
    );
    observer.observe(host);
    enabled.addEventListener("change", onResize);
    measure();
    update();
    document.fonts?.ready.then(measure);

    return () => {
      observer.disconnect();
      enabled.removeEventListener("change", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [steps]);

  return <span ref={marker} hidden />;
}
