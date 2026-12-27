import { describe, expect, mock, test } from "bun:test";
import { TEST_SECRET_KEY, TEST_SITE_KEY, reportCaptcha, reportLimits } from "@/features/human/config";
import { createLimiter } from "@/features/human/rate-limit";
import { checkHuman, exchangeToken, takeSubmitSlot } from "./human";

// Semua nilai rekaan.
const cookieSecret = "rahasia-penanda-cookie-rekaan-uji-0123456789";
const keys = { NEXT_PUBLIC_RECAPTCHA_SITE_KEY: "site-rekaan", RECAPTCHA_SECRET_KEY: "secret-rekaan", HUMAN_COOKIE_SECRET: cookieSecret };
const online = { NODE_ENV: "production", SITE_URL: "https://asrama.example" };
const local = { NODE_ENV: "production", SITE_URL: "http://localhost:3003" };
const formKey = "0b6f5d2e-8c1a-4f7e-9a3b-1c2d3e4f5a6b";
const otherKey = "1b6f5d2e-8c1a-4f7e-9a3b-1c2d3e4f5a6b";
const passes = () => mock(async () => true);
const noLimit = () => ({ ok: true as const });

describe("mode verifikasi form pengaduan", () => {
  test("kunci lengkap: verifikasi dipakai", () => {
    expect(reportCaptcha({ ...keys, ...online }).mode).toBe("on");
  });

  test("web online tanpa kunci atau kunci tidak sah: pengiriman ditolak dengan peringatan", () => {
    for (const env of [online, { ...keys, ...online, RECAPTCHA_SECRET_KEY: "" }, { ...keys, ...online, HUMAN_COOKIE_SECRET: "pendek" },
      { ...online, NEXT_PUBLIC_RECAPTCHA_SITE_KEY: TEST_SITE_KEY, RECAPTCHA_SECRET_KEY: TEST_SECRET_KEY, HUMAN_COOKIE_SECRET: cookieSecret }]) {
      const warn = mock(() => {});
      expect(reportCaptcha(env, warn).mode).toBe("blocked");
      expect(warn).toHaveBeenCalledTimes(1);
    }
  });

  test("lokal dan pengembangan tanpa kunci: form tetap jalan", () => {
    expect(reportCaptcha(local).mode).toBe("off");
    expect(reportCaptcha({ NODE_ENV: "development" }).mode).toBe("off");
  });

  test("kunci uji Google boleh di lokal", () => {
    expect(reportCaptcha({ ...local, NEXT_PUBLIC_RECAPTCHA_SITE_KEY: TEST_SITE_KEY, RECAPTCHA_SECRET_KEY: TEST_SECRET_KEY, HUMAN_COOKIE_SECRET: cookieSecret }).mode).toBe("on");
  });
});

describe("tukar token dengan cookie satu laporan", () => {
  const env = { ...keys, ...online };

  test("token lolos menghasilkan cookie yang hanya berlaku untuk isian form itu", async () => {
    const result = await exchangeToken(env, "token", formKey, "203.0.113.7", { hit: noLimit, verify: passes() });
    expect(result.ok).toBe(true);
    const cookie = result.ok ? result.cookie ?? undefined : undefined;
    expect(await checkHuman(env, cookie, formKey)).toBeNull();
    expect((await checkHuman(env, cookie, otherKey))?.code).toBe("HUMAN_REQUIRED");
    expect((await checkHuman(env, undefined, formKey))?.code).toBe("HUMAN_REQUIRED");
    expect((await checkHuman(env, `${cookie}x`, formKey))?.code).toBe("HUMAN_REQUIRED");
  });

  test("token ditolak Google atau kunci form tidak sah: tidak ada cookie", async () => {
    const fails = mock(async () => false);
    expect(await exchangeToken(env, "token", formKey, undefined, { hit: noLimit, verify: fails })).toMatchObject({ ok: false, code: "HUMAN_FAILED" });
    const verify = passes();
    expect(await exchangeToken(env, "token", "bukan-uuid", undefined, { hit: noLimit, verify })).toMatchObject({ ok: false, code: "HUMAN_FAILED" });
    expect(verify).not.toHaveBeenCalled();
  });

  test("web online tanpa kunci: ditolak tanpa memanggil Google", async () => {
    const verify = passes();
    expect(await exchangeToken({ ...online }, "token", formKey, undefined, { hit: noLimit, verify })).toMatchObject({ code: "REPORTS_UNAVAILABLE" });
    expect(await checkHuman({ ...online }, "apa-saja", formKey)).toMatchObject({ code: "REPORTS_UNAVAILABLE" });
    expect(verify).not.toHaveBeenCalled();
  });

  test("lokal tanpa kunci: tidak perlu cookie", async () => {
    expect(await exchangeToken(local, "", formKey, undefined)).toEqual({ ok: true, cookie: null });
    expect(await checkHuman(local, undefined, formKey)).toBeNull();
  });
});

describe("batas kiriman per IP", () => {
  test("bawaan 30 verifikasi dan 15 laporan, bisa diatur lewat env", () => {
    expect(reportLimits({})).toEqual({ verify: 30, submit: 15 });
    expect(reportLimits({ REPORT_VERIFY_LIMIT: "50", REPORT_SUBMIT_LIMIT: "20" })).toEqual({ verify: 50, submit: 20 });
    expect(reportLimits({ REPORT_VERIFY_LIMIT: "0", REPORT_SUBMIT_LIMIT: "abc" })).toEqual({ verify: 30, submit: 15 });
    expect(reportLimits({ REPORT_VERIFY_LIMIT: "-3", REPORT_SUBMIT_LIMIT: "2.5" })).toEqual({ verify: 30, submit: 15 });
  });

  test("lewat batas ditolak sampai jendela 10 menit berakhir, per IP", () => {
    const hit = createLimiter(10 * 60 * 1000);
    const start = 1_000_000;
    for (let index = 0; index < 3; index++) expect(hit("ip-a", 3, start).ok).toBe(true);
    const blocked = hit("ip-a", 3, start + 60_000);
    expect(blocked).toEqual({ ok: false, retryAfter: 540 });
    expect(hit("ip-b", 3, start + 60_000).ok).toBe(true);
    expect(hit("ip-a", 3, start + 10 * 60 * 1000).ok).toBe(true);
  });

  test("verifikasi dan laporan memakai batasnya masing-masing", async () => {
    const env = { ...keys, ...online, REPORT_VERIFY_LIMIT: "2", REPORT_SUBMIT_LIMIT: "1" };
    const hit = createLimiter(10 * 60 * 1000);
    const verify = passes();
    expect((await exchangeToken(env, "t", formKey, "ip", { hit, verify })).ok).toBe(true);
    expect((await exchangeToken(env, "t", formKey, "ip", { hit, verify })).ok).toBe(true);
    const third = await exchangeToken(env, "t", formKey, "ip", { hit, verify });
    expect(third).toMatchObject({ ok: false, code: "SITE_RATE_LIMITED" });
    expect(verify).toHaveBeenCalledTimes(2);

    const submit = createLimiter(10 * 60 * 1000);
    expect(takeSubmitSlot(env, "ip", submit)).toBeNull();
    const limited = takeSubmitSlot(env, "ip", submit);
    expect(limited?.code).toBe("SITE_RATE_LIMITED");
    expect(limited?.retryAfter).toBeGreaterThan(0);
  });
});
