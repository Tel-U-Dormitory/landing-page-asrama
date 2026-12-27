// Batas jumlah per kunci (IP) dalam jendela waktu tetap, disimpan di memori proses.
// Situs ini tidak punya database: batas hilang saat server restart dan tidak dibagi antar-instance.
// RESORA tetap membatasi di sisinya sendiri.
const MAX_KEYS = 10_000;

export function createLimiter(windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();

  return function hit(key: string, limit: number, now = Date.now()): { ok: true } | { ok: false; retryAfter: number } {
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      // Bersihkan entri lama sebelum peta tumbuh tanpa batas.
      if (hits.size >= MAX_KEYS) for (const [old, value] of hits) if (value.resetAt <= now) hits.delete(old);
      // Masih penuh: buang entri tertua supaya memori tetap terbatas.
      if (hits.size >= MAX_KEYS) hits.delete(hits.keys().next().value as string);
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    if (entry.count >= limit) return { ok: false, retryAfter: Math.ceil((entry.resetAt - now) / 1000) };
    entry.count += 1;
    return { ok: true };
  };
}
