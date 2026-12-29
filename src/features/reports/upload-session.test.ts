import { expect, test } from "bun:test";
import { signHuman, verifyHuman } from "@/features/human/cookie";
import { exchangeToken, REPORT_COOKIE_MAX_AGE } from "./human";
import { checkReportSession, issueUploadSession, REPORT_UPLOAD_MAX_AGE } from "./upload-session";
const env = { NEXT_PUBLIC_RECAPTCHA_SITE_KEY: "site-rekaan", RECAPTCHA_SECRET_KEY: "secret-rekaan", HUMAN_COOKIE_SECRET: "rahasia-cookie-rekaan-lebih-dari-32-karakter" };
const key = "8f52a2d0-109b-49dd-a757-a85e7abb1211";
test("sesi unggah satu jam tetap terikat form setelah cookie biasa kedaluwarsa, tidak diperpanjang", async () => {
  const result = await exchangeToken(env, "token", key, undefined, { hit: () => ({ ok: true as const }), verify: async () => true });
  if (!result.ok) throw Error("fixture");
  const cookie = result.cookie!;
  const lease = await issueUploadSession(env, cookie, undefined, key);
  expect(lease).toBeTruthy();
  const later = Date.now() + 11 * 60 * 1000;
  expect(await verifyHuman(env.HUMAN_COOKIE_SECRET, `report:${key}`, cookie, REPORT_COOKIE_MAX_AGE, later)).toBe(false);
  expect(await checkReportSession(env, undefined, lease!, key, later)).toBeNull();
  expect(await checkReportSession(env, undefined, lease!, crypto.randomUUID(), later)).toMatchObject({ code: "HUMAN_REQUIRED" });
  expect(await checkReportSession(env, undefined, lease!, key, Date.now() + 61 * 60 * 1000)).toMatchObject({ code: "HUMAN_REQUIRED" });
  expect(await issueUploadSession(env, cookie, lease!, key)).toBeNull();
});
test("parts/complete tidak mendapat sesi dari cookie aspirasi atau sesi unggah saja", async () => {
  const aspiration = await signHuman(env.HUMAN_COOKIE_SECRET, `aspiration:${key}`, REPORT_COOKIE_MAX_AGE);
  expect(await checkReportSession(env, undefined, aspiration, key)).toMatchObject({ code: "HUMAN_REQUIRED" });
  expect(await issueUploadSession(env, aspiration, undefined, key)).toBeNull();
  expect(await issueUploadSession(env, undefined, undefined, key)).toBeNull();
  expect(await verifyHuman(env.HUMAN_COOKIE_SECRET, `aspiration:${key}`, await signHuman(env.HUMAN_COOKIE_SECRET, `report-upload:${key}`, REPORT_UPLOAD_MAX_AGE), REPORT_COOKIE_MAX_AGE)).toBe(false);
});
