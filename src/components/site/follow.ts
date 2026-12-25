// Gerakan yang menyusul guliran secara halus, bukan menempel kaku padanya.

/** Satu langkah mendekati target. Berbasis waktu, jadi rasanya sama di layar 60 Hz maupun 120 Hz. */
export function approach(current: number, target: number, dt: number, tau: number, epsilon = 0.0004) {
  const next = current + (target - current) * (1 - Math.exp(-dt / tau));
  return Math.abs(target - next) < epsilon ? target : next;
}

/**
 * Menjalankan render hanya selama nilai belum sampai ke target, lalu berhenti sendiri.
 * render boleh mengembalikan true untuk meminta frame berikutnya.
 */
export function createFollower({ read, render, tau }: { read: () => number; render: (value: number, dt: number) => boolean | void; tau: () => number }) {
  let current = Number.NaN;
  let last = 0;
  let frame = 0;
  const step = (now: number) => {
    const dt = last ? Math.min(64, now - last) : 16;
    last = now;
    const target = read();
    current = Number.isNaN(current) ? target : approach(current, target, dt, tau());
    const more = render(current, dt);
    if (current !== target || more) frame = requestAnimationFrame(step);
    else { frame = 0; last = 0; }
  };
  return {
    kick() { if (!frame) frame = requestAnimationFrame(step); },
    /** Langsung ke posisi target, misalnya saat baru dibuka atau sudah di luar layar. */
    jump() { current = read(); render(current, 16); },
    stop() { cancelAnimationFrame(frame); frame = 0; last = 0; },
  };
}
