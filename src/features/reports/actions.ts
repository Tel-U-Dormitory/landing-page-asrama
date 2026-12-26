"use server";

import { headers } from "next/headers";
import { callReports } from "./api";
import { reportConfig } from "./config";

export type UploadTarget = { uploadId: string; url: string; method: string; headers: Record<string, string> };
export type ReportInput = {
  name: string; studentId: string; buildingSlug: string; category: string;
  description: string; uploadIds: string[]; consent: boolean;
};

const off = { ok: false, code: "REPORTS_UNAVAILABLE", fields: [] as string[] } as const;

// Alamat pelapor hanya dipakai RESORA untuk membatasi frekuensi. Entri terakhir
// ditulis proxy di depan situs; entri sebelumnya bisa dikarang pengirim.
async function reporter(): Promise<Record<string, string>> {
  const ip = (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return ip ? { "x-reporter-ip": ip } : {};
}

export async function startUploads(files: { contentType: string; size: number }[]) {
  if (!reportConfig()) return { ...off, fields: [] };
  return callReports<{ uploads: UploadTarget[] }>(process.env, "/uploads", { files }, await reporter());
}

export async function sendReport(input: ReportInput, idempotencyKey: string) {
  if (!reportConfig()) return { ...off, fields: [] };
  return callReports<{ referenceCode: string }>(process.env, "", input, {
    ...(await reporter()),
    "idempotency-key": idempotencyKey,
  });
}
