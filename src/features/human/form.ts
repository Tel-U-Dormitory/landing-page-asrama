// Verifikasi manusia untuk form publik, terpisah dari Next supaya bisa dites.
// Token reCAPTCHA hanya bisa diperiksa sekali, padahal satu laporan bisa memanggil server dua kali
// (unggah foto lalu kirim). Jadi token ditukar sekali dengan cookie bertanda tangan untuk satu isian form.
import { REPORT_LIMIT_WINDOW_MS, reportCaptcha, reportLimits } from "@/features/human/config";
import { signHuman, verifyHuman } from "@/features/human/cookie";
import { createLimiter } from "@/features/human/rate-limit";
import { verifyRecaptcha } from "@/features/human/siteverify";

type Env = Record<string, string | undefined>;
export type HumanFailure = { ok: false; code: string; fields: string[]; retryAfter?: number };

export const FORM_COOKIE_MAX_AGE = 10 * 60;
const FORM_KEY = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const fail = (code: string, retryAfter?: number): HumanFailure => ({ ok: false, code, fields: [], ...(retryAfter ? { retryAfter } : {}) });
// Cookie hanya berlaku untuk isian form yang memintanya.
export function createFormHuman(kind: "report" | "aspiration", unavailable: string) {
  const scope = (formKey: string) => `${kind}:${formKey}`;

  const verifyHits = createLimiter(REPORT_LIMIT_WINDOW_MS);
  const submitHits = createLimiter(REPORT_LIMIT_WINDOW_MS);

  async function exchangeToken(
    env: Env, token: unknown, formKey: unknown, ip: string | undefined,
    deps = { hit: verifyHits, verify: verifyRecaptcha },
  ): Promise<{ ok: true; cookie: string | null } | HumanFailure> {
    const captcha = reportCaptcha(env);
    if (captcha.mode === "off") return { ok: true, cookie: null };
    if (captcha.mode === "blocked") return fail(unavailable);
    if (typeof formKey !== "string" || !FORM_KEY.test(formKey)) return fail("HUMAN_FAILED");
    const limit = deps.hit(ip ?? "tanpa-ip", reportLimits(env).verify);
    if (!limit.ok) return fail("SITE_RATE_LIMITED", limit.retryAfter);
    if (!(await deps.verify(captcha.keys.secret, token, ip))) return fail("HUMAN_FAILED");
    return { ok: true, cookie: await signHuman(captcha.keys.cookieSecret, scope(formKey), FORM_COOKIE_MAX_AGE) };
  }

  // Dipanggil sebelum unggah foto dan sebelum kirim laporan.
  async function checkHuman(env: Env, cookie: string | undefined, formKey: unknown): Promise<HumanFailure | null> {
    const captcha = reportCaptcha(env);
    if (captcha.mode === "off") return null;
    if (captcha.mode === "blocked") return fail(unavailable);
    if (typeof formKey !== "string" || !FORM_KEY.test(formKey)) return fail("HUMAN_REQUIRED");
    return (await verifyHuman(captcha.keys.cookieSecret, scope(formKey), cookie, FORM_COOKIE_MAX_AGE)) ? null : fail("HUMAN_REQUIRED");
  }

  function takeSubmitSlot(env: Env, ip: string | undefined, hit = submitHits): HumanFailure | null {
    const limit = hit(ip ?? "tanpa-ip", reportLimits(env).submit);
    return limit.ok ? null : fail("SITE_RATE_LIMITED", limit.retryAfter);
  }

  return { exchangeToken, checkHuman, takeSubmitSlot };
}
