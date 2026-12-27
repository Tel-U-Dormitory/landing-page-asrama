import { NextResponse } from "next/server";
import { gateConfig } from "@/features/human/config";
import { GATE_COOKIE, GATE_MAX_AGE, gateCookieOptions, signHuman } from "@/features/human/cookie";
import { safeNext } from "@/features/human/guard";
import { verifyRecaptcha } from "@/features/human/siteverify";

const noStore = { "cache-control": "private, no-store" };

// Location relatif, supaya tetap benar di belakang proxy yang mengganti host.
function go(location: string) {
  return new NextResponse(null, { status: 303, headers: { ...noStore, location } });
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  const next = safeNext(form?.get("next"));
  const keys = gateConfig();
  if (!keys) return go(next);
  // Entri terakhir X-Forwarded-For ditulis proxy di depan situs; entri sebelumnya bisa dikarang pengirim.
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (!(await verifyRecaptcha(keys.secret, form?.get("g-recaptcha-response"), ip))) {
    return go(`/verifikasi?next=${encodeURIComponent(next)}&gagal=1`);
  }
  const response = go(next);
  response.cookies.set(GATE_COOKIE, await signHuman(keys.cookieSecret, "gate", GATE_MAX_AGE), gateCookieOptions());
  return response;
}
