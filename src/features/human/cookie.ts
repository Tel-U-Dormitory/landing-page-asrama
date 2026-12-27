// Cookie "sudah diverifikasi" berbentuk `<kedaluwarsa>.<HMAC-SHA256>`, diperiksa di server.
// Memakai Web Crypto supaya bisa dipanggil dari proxy maupun route handler.
export const GATE_COOKIE = "tud_human";
export const GATE_MAX_AGE = 24 * 60 * 60;

const encoder = new TextEncoder();

async function hmac(secret: string, message: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return Buffer.from(await crypto.subtle.sign("HMAC", key, encoder.encode(message))).toString("base64url");
}

// Perbandingan waktu-konstan supaya tanda tangan tidak bisa ditebak dari lama jawaban.
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let index = 0; index < a.length; index++) diff |= a.charCodeAt(index) ^ b.charCodeAt(index);
  return diff === 0;
}

// `scope` memisahkan cookie untuk tujuan berbeda, supaya tanda tangan satu tidak berlaku di yang lain.
export async function signHuman(secret: string, scope: string, maxAge: number, now = Date.now()) {
  const expires = Math.floor(now / 1000) + maxAge;
  return `${expires}.${await hmac(secret, `${scope}:${expires}`)}`;
}

export async function verifyHuman(secret: string, scope: string, value: string | undefined, maxAge: number, now = Date.now()) {
  const match = /^(\d{1,12})\.([\w-]{43})$/.exec(value ?? "");
  if (!match) return false;
  const expires = Number(match[1]);
  const current = Math.floor(now / 1000);
  // Masa berlaku yang melebihi batas berarti dibuat dengan aturan lain; tolak.
  if (expires <= current || expires > current + maxAge) return false;
  return same(match[2], await hmac(secret, `${scope}:${expires}`));
}

export function gateCookieOptions(env: Record<string, string | undefined> = process.env) {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: GATE_MAX_AGE,
  };
}
