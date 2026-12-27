"use server";

import { cookies, headers } from "next/headers";
import { callReports } from "./api";
import { reportConfig } from "./config";
import { REPORT_COOKIE, REPORT_COOKIE_MAX_AGE, checkHuman, exchangeToken, takeSubmitSlot } from "./human";

export type UploadTarget = { uploadId: string; url: string; method: string; headers: Record<string, string> };
export type ReportInput = {
  name: string; studentId: string; buildingSlug: string; category: string;
  description: string; uploadIds: string[]; consent: boolean;
};

const off = { ok: false, code: "REPORTS_UNAVAILABLE", fields: [] as string[] } as const;

// Alamat pelapor hanya dipakai untuk membatasi frekuensi. Entri terakhir
// ditulis proxy di depan situs; entri sebelumnya bisa dikarang pengirim.
async function reporterIp() {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || undefined;
}

async function reporter(): Promise<Record<string, string>> {
  const ip = await reporterIp();
  return ip ? { "x-reporter-ip": ip } : {};
}

// Token reCAPTCHA ditukar sekali dengan cookie bertanda tangan untuk isian form ini.
export async function verifyReportHuman(token: string, formKey: string) {
  if (!reportConfig()) return { ...off, fields: [] };
  const result = await exchangeToken(process.env, token, formKey, await reporterIp());
  if (!result.ok) return result;
  if (result.cookie) {
    (await cookies()).set(REPORT_COOKIE, result.cookie, {
      httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: REPORT_COOKIE_MAX_AGE,
    });
  }
  return { ok: true } as const;
}

async function human(formKey: string) {
  return checkHuman(process.env, (await cookies()).get(REPORT_COOKIE)?.value, formKey);
}

export async function startUploads(files: { contentType: string; size: number }[], formKey: string) {
  if (!reportConfig()) return { ...off, fields: [] };
  const denied = await human(formKey);
  if (denied) return denied;
  return callReports<{ uploads: UploadTarget[] }>(process.env, "/uploads", { files }, await reporter());
}

export async function sendReport(input: ReportInput, idempotencyKey: string) {
  if (!reportConfig()) return { ...off, fields: [] };
  const denied = (await human(idempotencyKey)) ?? takeSubmitSlot(process.env, await reporterIp());
  if (denied) return denied;
  const result = await callReports<{ referenceCode: string }>(process.env, "", input, {
    ...(await reporter()),
    "idempotency-key": idempotencyKey,
  });
  // Satu cookie untuk satu laporan: setelah tersimpan, laporan berikutnya harus verifikasi lagi.
  if (result.ok) (await cookies()).delete(REPORT_COOKIE);
  return result;
}
