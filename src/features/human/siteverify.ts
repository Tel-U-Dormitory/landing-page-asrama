// Pemeriksaan token reCAPTCHA di server. Gagal jaringan dianggap tidak lolos.
const SITEVERIFY = "https://www.google.com/recaptcha/api/siteverify";

export async function verifyRecaptcha(secret: string, token: unknown, remoteIp?: string, send: typeof fetch = fetch) {
  if (typeof token !== "string" || !token || token.length > 4096) return false;
  const body = new URLSearchParams({ secret, response: token });
  if (remoteIp) body.set("remoteip", remoteIp);
  try {
    const response = await send(SITEVERIFY, {
      method: "POST",
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return false;
    const payload = await response.json();
    return payload?.success === true;
  } catch {
    return false;
  }
}
