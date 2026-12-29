import { expect, test } from "bun:test";
import * as reports from "@/features/reports/human";
import * as aspirations from "./human";

const env = { NEXT_PUBLIC_RECAPTCHA_SITE_KEY: "site-rekaan", RECAPTCHA_SECRET_KEY: "secret-rekaan", HUMAN_COOKIE_SECRET: "rahasia-cookie-rekaan-lebih-dari-32-karakter", REPORT_SUBMIT_LIMIT: "1", REPORT_VERIFY_LIMIT: "1" };
const key = "8f52a2d0-109b-49dd-a757-a85e7abb1211";
const pass = { hit: () => ({ ok: true as const }), verify: async () => true };

test("cookie aspirasi dan pengaduan tidak saling berlaku walau formKey sama", async () => {
  expect(aspirations.ASPIRATION_COOKIE).not.toBe(String(reports.REPORT_COOKIE));
  const report = await reports.exchangeToken(env, "token", key, undefined, pass);
  const aspiration = await aspirations.exchangeToken(env, "token", key, undefined, pass);
  if (!report.ok || !aspiration.ok) throw new Error("verifikasi rekaan gagal");
  expect(await reports.checkHuman(env, report.cookie ?? undefined, key)).toBeNull();
  expect(await aspirations.checkHuman(env, aspiration.cookie ?? undefined, key)).toBeNull();
  expect(await aspirations.checkHuman(env, report.cookie ?? undefined, key)).toMatchObject({ code: "HUMAN_REQUIRED" });
  expect(await reports.checkHuman(env, aspiration.cookie ?? undefined, key)).toMatchObject({ code: "HUMAN_REQUIRED" });
});
test("jatah kirim dan verifikasi kedua form tidak saling menghabiskan", async () => {
  const ip = "203.0.113.83";
  expect(reports.takeSubmitSlot(env, ip)).toBeNull();
  expect(reports.takeSubmitSlot(env, ip)).toMatchObject({ code: "SITE_RATE_LIMITED" });
  expect(aspirations.takeSubmitSlot(env, ip)).toBeNull();
  expect(aspirations.takeSubmitSlot(env, ip)).toMatchObject({ code: "SITE_RATE_LIMITED" });
  // Instance bawaan menggunakan hit terpisah; verifikasi Google tidak perlu dipanggil saat batas sudah habis.
  const a = await reports.exchangeToken(env, "", key, ip);
  const b = await aspirations.exchangeToken(env, "", key, ip);
  expect(a).toMatchObject({ code: "HUMAN_FAILED" });
  expect(b).toMatchObject({ code: "HUMAN_FAILED" });
  expect(await reports.exchangeToken(env, "", key, ip)).toMatchObject({ code: "SITE_RATE_LIMITED" });
  expect(await aspirations.exchangeToken(env, "", key, ip)).toMatchObject({ code: "SITE_RATE_LIMITED" });
});
test("aspirasi gagal aman saat online tanpa kunci dan berjalan di lokal tanpa kunci", async () => {
  expect(await aspirations.checkHuman({ NODE_ENV: "production", SITE_URL: "https://asrama.example" }, undefined, key)).toMatchObject({ code: "ASPIRATIONS_UNAVAILABLE" });
  expect(await aspirations.checkHuman({ NODE_ENV: "development" }, undefined, key)).toBeNull();
});
