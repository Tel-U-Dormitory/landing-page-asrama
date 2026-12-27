// Konfigurasi verifikasi manusia (Google reCAPTCHA v2 checkbox). Hanya dibaca di server.
type Env = Record<string, string | undefined>;

// Kunci uji resmi Google: selalu lolos, jadi tidak boleh dipakai di web online.
export const TEST_SITE_KEY = "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI";
export const TEST_SECRET_KEY = "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe";
const MIN_COOKIE_SECRET = 32;

export type RecaptchaKeys = { siteKey: string; secret: string; cookieSecret: string };

// Online berarti build produksi yang melayani alamat selain loopback.
// SITE_URL kosong atau rusak di produksi dianggap online, supaya aturannya tidak lolos karena salah ketik.
export function isOnline(env: Env) {
  if (env.NODE_ENV !== "production") return false;
  try {
    return !["localhost", "127.0.0.1", "[::1]"].includes(new URL(env.SITE_URL ?? "").hostname);
  } catch {
    return true;
  }
}

export function recaptchaKeys(env: Env): { ok: true; keys: RecaptchaKeys } | { ok: false; problem: string } {
  const siteKey = env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY?.trim();
  const secret = env.RECAPTCHA_SECRET_KEY?.trim();
  const cookieSecret = env.HUMAN_COOKIE_SECRET?.trim();
  if (!siteKey || !secret) return { ok: false, problem: "NEXT_PUBLIC_RECAPTCHA_SITE_KEY atau RECAPTCHA_SECRET_KEY kosong" };
  if (!cookieSecret || cookieSecret.length < MIN_COOKIE_SECRET) {
    return { ok: false, problem: `HUMAN_COOKIE_SECRET kosong atau kurang dari ${MIN_COOKIE_SECRET} karakter` };
  }
  if (isOnline(env) && (siteKey === TEST_SITE_KEY || secret === TEST_SECRET_KEY)) {
    return { ok: false, problem: "kunci uji Google tidak boleh dipakai di web online" };
  }
  return { ok: true, keys: { siteKey, secret, cookieSecret } };
}

const warned = new Set<string>();
function warnOnce(message: string) {
  if (warned.has(message)) return;
  warned.add(message);
  console.warn(message);
}

// Form pengaduan: di web online, kunci kosong atau tidak sah berarti pengiriman ditolak (bukan dilewati).
// Di lokal dan pengembangan tanpa kunci, form tetap jalan supaya bisa diuji.
export type ReportCaptcha = { mode: "on"; keys: RecaptchaKeys } | { mode: "off" } | { mode: "blocked" };

export function reportCaptcha(env: Env = process.env, warn: (message: string) => void = warnOnce): ReportCaptcha {
  const result = recaptchaKeys(env);
  if (result.ok) return { mode: "on", keys: result.keys };
  if (!isOnline(env)) return { mode: "off" };
  warn(`[verifikasi] Pengiriman pengaduan ditolak: ${result.problem}.`);
  return { mode: "blocked" };
}

// Batas per IP untuk form pengaduan. Penghuni bisa berbagi satu IP WiFi, jadi bawaannya longgar.
export const REPORT_LIMIT_WINDOW_MS = 10 * 60 * 1000;

function positiveInt(value: string | undefined, fallback: number) {
  const parsed = Number(value?.trim());
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : fallback;
}

export function reportLimits(env: Env = process.env) {
  return {
    verify: positiveInt(env.REPORT_VERIFY_LIMIT, 30),
    submit: positiveInt(env.REPORT_SUBMIT_LIMIT, 15),
  };
}

// Gerbang halaman: mati secara bawaan. Bila dinyalakan tetapi kuncinya tidak lengkap,
// gerbang dimatikan dengan peringatan di log, supaya seluruh web tidak terkunci.
export function gateConfig(env: Env = process.env, warn: (message: string) => void = warnOnce): RecaptchaKeys | undefined {
  if (env.RECAPTCHA_GATE_ENABLED?.trim().toLowerCase() !== "true") return undefined;
  const result = recaptchaKeys(env);
  if (result.ok) return result.keys;
  warn(`[verifikasi] Gerbang halaman dimatikan: ${result.problem}.`);
  return undefined;
}
