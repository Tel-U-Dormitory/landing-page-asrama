import { MAX_HIGHLIGHTS, type Highlight, type HighlightPlatform, type HighlightRegistration, type Highlights } from "./model";

// Hanya URL postingan dari host resmi yang diterima, supaya kartu tidak bisa menautkan ke situs lain.
const INSTAGRAM_HOSTS = ["instagram.com", "www.instagram.com"];
const TIKTOK_HOSTS = ["tiktok.com", "www.tiktok.com", "m.tiktok.com"];
const INSTAGRAM_PATH = /^\/(p|reel|tv)\/([A-Za-z0-9_-]{5,40})\/?$/;
const TIKTOK_PATH = /^\/@([A-Za-z0-9._]{1,40})\/video\/(\d{8,25})\/?$/;

export function parsePost(platform: HighlightPlatform, value: string): { url: string; video: boolean } | null {
  let url: URL;
  try { url = new URL(value); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const host = url.hostname.toLowerCase();
  if (platform === "INSTAGRAM" && INSTAGRAM_HOSTS.includes(host)) {
    const match = INSTAGRAM_PATH.exec(url.pathname);
    if (!match) return null;
    const [, kind, code] = match;
    return { url: `https://www.instagram.com/${kind}/${code}/`, video: kind !== "p" };
  }
  if (platform === "TIKTOK" && TIKTOK_HOSTS.includes(host)) {
    const match = TIKTOK_PATH.exec(url.pathname);
    if (!match) return null;
    const [, user, id] = match;
    return { url: `https://www.tiktok.com/@${user}/video/${id}`, video: true };
  }
  return null;
}

const text = (value: unknown, max: number) => typeof value === "string" && value.trim() && value.trim().length <= max ? value.trim() : null;

// Gambar pratinjau: path lokal situs atau HTTPS. Selain itu dibuang, kartu memakai latar polos.
function image(value: unknown): Highlight["thumbnail"] {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const src = text(input.url, 2048);
  if (!src || !(src.startsWith("https://") || (src.startsWith("/") && !src.startsWith("//")))) return null;
  return { url: src, alt: text(input.alt, 300) ?? "" };
}

// Waktu wajib menyebut zona (Z atau +07:00), supaya batas pendaftaran tidak bergeser mengikuti zona server.
const ZONED_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;

// Kartu pendaftaran tampil bila ada judul dan link HTTPS sah, dan batasnya (bila ada) belum lewat.
// closesAt yang tidak bisa dibaca membuat kartu disembunyikan, supaya pendaftaran yang mungkin
// sudah tutup tidak tetap tampil.
function registration(value: unknown, now: Date): HighlightRegistration | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;
  const title = text(input.title, 120);
  const link = text(input.url, 2048);
  if (!title || !link) return null;
  let closesAt: string | null = null;
  if (input.closesAt !== undefined && input.closesAt !== null) {
    const time = typeof input.closesAt === "string" && ZONED_TIME.test(input.closesAt) ? Date.parse(input.closesAt) : NaN;
    if (!Number.isFinite(time) || time <= now.getTime()) return null;
    closesAt = new Date(time).toISOString();
  }
  try {
    const url = new URL(link);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    return { title, description: text(input.description, 300), url: url.href, closesAt };
  } catch {
    return null;
  }
}

const MONTHS = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

// "31 Januari 2027, pukul 23.59 WIB". Dihitung manual (UTC+7, tanpa Intl) supaya hasil server dan
// browser sama persis dan tidak memicu beda hidrasi.
export function deadlineWib(iso: string) {
  const wib = new Date(Date.parse(iso) + 7 * 60 * 60 * 1000);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${wib.getUTCDate()} ${MONTHS[wib.getUTCMonth()]} ${wib.getUTCFullYear()}, pukul ${pad(wib.getUTCHours())}.${pad(wib.getUTCMinutes())} WIB`;
}

// Butir yang tidak sah dibuang satu per satu, supaya satu kesalahan isian tidak menghapus seluruh section.
export function parseHighlights(payload: unknown, limit = MAX_HIGHLIGHTS, now = new Date()): Highlights {
  const input = payload && typeof payload === "object" ? payload as Record<string, unknown> : {};
  const items = (Array.isArray(input.items) ? input.items : []).flatMap((raw): Highlight[] => {
    if (!raw || typeof raw !== "object") return [];
    const item = raw as Record<string, unknown>;
    const platform = item.platform === "INSTAGRAM" || item.platform === "TIKTOK" ? item.platform : null;
    const id = text(item.id, 100);
    const title = text(item.title, 160);
    const post = platform && typeof item.url === "string" ? parsePost(platform, item.url) : null;
    if (!platform || !id || !title || !post || !Number.isSafeInteger(item.sortOrder)) return [];
    return [{ id, platform, ...post, title, thumbnail: image(item.thumbnail), sortOrder: Number(item.sortOrder) }];
  });
  const unique = items.filter((item, index) => items.findIndex((other) => other.id === item.id) === index);
  return {
    items: unique.sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id)).slice(0, limit),
    registration: registration(input.registration, now),
  };
}

// Section disembunyikan hanya bila postingan dan kartu pendaftaran dua-duanya tidak ada.
export const hasHighlights = (highlights: Highlights) => highlights.items.length > 0 || highlights.registration !== null;
