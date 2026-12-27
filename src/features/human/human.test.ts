import { describe, expect, mock, test } from "bun:test";
import { NextRequest } from "next/server";
import { gateResponse } from "@/proxy";
import { TEST_SECRET_KEY, TEST_SITE_KEY, gateConfig, isOnline, recaptchaKeys } from "./config";
import { GATE_COOKIE, GATE_MAX_AGE, gateCookieOptions, signHuman, verifyHuman } from "./cookie";
import { isCrawler, isOpenPath, safeNext } from "./guard";
import { verifyRecaptcha } from "./siteverify";

// Semua nilai di bawah rekaan.
const cookieSecret = "rahasia-penanda-cookie-rekaan-uji-0123456789";
const realKeys = { NEXT_PUBLIC_RECAPTCHA_SITE_KEY: "site-rekaan", RECAPTCHA_SECRET_KEY: "secret-rekaan", HUMAN_COOKIE_SECRET: cookieSecret };
const testKeys = { NEXT_PUBLIC_RECAPTCHA_SITE_KEY: TEST_SITE_KEY, RECAPTCHA_SECRET_KEY: TEST_SECRET_KEY, HUMAN_COOKIE_SECRET: cookieSecret };
const online = { NODE_ENV: "production", SITE_URL: "https://asrama.example" };
const local = { NODE_ENV: "production", SITE_URL: "http://localhost:3003" };

describe("konfigurasi gerbang", () => {
  test("mati secara bawaan", () => {
    expect(gateConfig({ ...realKeys })).toBeUndefined();
    expect(gateConfig({ ...realKeys, RECAPTCHA_GATE_ENABLED: "false" })).toBeUndefined();
  });

  test("menyala bila diaktifkan dan kuncinya lengkap", () => {
    expect(gateConfig({ ...realKeys, ...online, RECAPTCHA_GATE_ENABLED: "true" })?.siteKey).toBe("site-rekaan");
  });

  test("menyala tapi kunci atau rahasia kosong: dimatikan dengan peringatan, web tidak terkunci", () => {
    for (const missing of ["NEXT_PUBLIC_RECAPTCHA_SITE_KEY", "RECAPTCHA_SECRET_KEY", "HUMAN_COOKIE_SECRET"]) {
      const warn = mock(() => {});
      expect(gateConfig({ ...realKeys, [missing]: " ", RECAPTCHA_GATE_ENABLED: "true" }, warn)).toBeUndefined();
      expect(warn).toHaveBeenCalledTimes(1);
    }
    const warn = mock(() => {});
    expect(gateConfig({ ...realKeys, HUMAN_COOKIE_SECRET: "pendek", RECAPTCHA_GATE_ENABLED: "true" }, warn)).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  test("kunci uji Google ditolak di web online, boleh di lokal dan saat pengembangan", () => {
    expect(isOnline(online)).toBe(true);
    expect(isOnline(local)).toBe(false);
    expect(isOnline({ NODE_ENV: "development", SITE_URL: "https://asrama.example" })).toBe(false);
    expect(isOnline({ NODE_ENV: "production" })).toBe(true);
    expect(recaptchaKeys({ ...testKeys, ...online }).ok).toBe(false);
    expect(recaptchaKeys({ ...realKeys, ...online, NEXT_PUBLIC_RECAPTCHA_SITE_KEY: TEST_SITE_KEY }).ok).toBe(false);
    expect(recaptchaKeys({ ...testKeys, ...local }).ok).toBe(true);
    expect(recaptchaKeys({ ...testKeys, NODE_ENV: "development" }).ok).toBe(true);
    const warn = mock(() => {});
    expect(gateConfig({ ...testKeys, ...online, RECAPTCHA_GATE_ENABLED: "true" }, warn)).toBeUndefined();
    expect(warn).toHaveBeenCalledTimes(1);
  });
});

describe("cookie bertanda tangan", () => {
  const now = Date.UTC(2026, 11, 28, 8);

  test("cookie yang sah diterima sampai masa berlakunya habis", async () => {
    const value = await signHuman(cookieSecret, "gate", GATE_MAX_AGE, now);
    expect(await verifyHuman(cookieSecret, "gate", value, GATE_MAX_AGE, now)).toBe(true);
    expect(await verifyHuman(cookieSecret, "gate", value, GATE_MAX_AGE, now + (GATE_MAX_AGE - 1) * 1000)).toBe(true);
    expect(await verifyHuman(cookieSecret, "gate", value, GATE_MAX_AGE, now + GATE_MAX_AGE * 1000)).toBe(false);
  });

  test("tanda tangan palsu, diutak-atik, rahasia lain, atau tujuan lain ditolak", async () => {
    const value = await signHuman(cookieSecret, "gate", GATE_MAX_AGE, now);
    const [expires, signature] = value.split(".");
    const flipped = `${signature.slice(0, -1)}${signature.endsWith("A") ? "B" : "A"}`;
    expect(await verifyHuman(cookieSecret, "gate", `${expires}.${flipped}`, GATE_MAX_AGE, now)).toBe(false);
    expect(await verifyHuman(cookieSecret, "gate", `${Number(expires) + 60}.${signature}`, GATE_MAX_AGE, now)).toBe(false);
    expect(await verifyHuman(`${cookieSecret}-lain`, "gate", value, GATE_MAX_AGE, now)).toBe(false);
    expect(await verifyHuman(cookieSecret, "report", value, GATE_MAX_AGE, now)).toBe(false);
    for (const junk of [undefined, "", "abc", "1.2", `${expires}.${signature}.x`, `-1.${signature}`]) {
      expect(await verifyHuman(cookieSecret, "gate", junk, GATE_MAX_AGE, now)).toBe(false);
    }
  });

  test("masa berlaku melebihi batas ditolak walau tanda tangannya benar", async () => {
    const value = await signHuman(cookieSecret, "gate", GATE_MAX_AGE * 30, now);
    expect(await verifyHuman(cookieSecret, "gate", value, GATE_MAX_AGE, now)).toBe(false);
  });

  test("atribut cookie: httpOnly, SameSite=Lax, 24 jam, Secure hanya di produksi", () => {
    expect(gateCookieOptions({ NODE_ENV: "production" })).toEqual({ httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 86_400 });
    expect(gateCookieOptions({ NODE_ENV: "development" }).secure).toBe(false);
  });
});

describe("alamat tujuan setelah verifikasi", () => {
  test("path di situs sendiri dipertahankan", () => {
    expect(safeNext("/berita/judul?kategori=pengumuman#isi")).toBe("/berita/judul?kategori=pengumuman#isi");
    expect(safeNext("/")).toBe("/");
  });

  test("open redirect dan nilai aneh kembali ke beranda", () => {
    for (const value of [
      undefined, null, 42, ["/berita"], "", "berita", "https://jahat.example", "//jahat.example", "/\\jahat.example",
      "\\\\jahat.example", "/%5Cjahat", "/\tjahat", "/\n//jahat.example", "javascript:alert(1)", "/verifikasi", "/verifikasi?next=/x",
    ]) {
      const result = safeNext(value);
      expect(result.startsWith("/")).toBe(true);
      expect(result.startsWith("//")).toBe(false);
      expect(result).not.toContain("jahat.example");
      expect(result.startsWith("/verifikasi")).toBe(false);
    }
  });
});

describe("jalur dan pengunjung yang tidak diperiksa", () => {
  test("berkas statis, metadata, dan tanda hidup", () => {
    for (const path of ["/robots.txt", "/sitemap.xml", "/favicon.ico", "/icon.png", "/healthz", "/_next/static/chunks/a.js", "/asrama/foto.webp", "/fonts/a.woff2", "/verifikasi", "/verifikasi/kirim"]) {
      expect(isOpenPath(path)).toBe(true);
    }
    for (const path of ["/", "/berita", "/pengaduan", "/events/simulasi", "/verifikasi-palsu-tidak"]) {
      expect(isOpenPath(path) && !path.startsWith("/verifikasi")).toBe(false);
    }
  });

  test("crawler mesin pencari dan pratinjau link dikenali dari User-Agent", () => {
    for (const agent of [
      "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
      "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)",
      "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
      "WhatsApp/2.23.20.0 A",
      "TelegramBot (like TwitterBot)",
      "Twitterbot/1.0",
      "LinkedInBot/1.0",
      "Slackbot-LinkExpanding 1.0",
      "Discordbot/2.0",
    ]) expect(isCrawler(agent)).toBe(true);
    for (const agent of [null, "", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0 Safari/537.36", "curl/8.4.0"]) {
      expect(isCrawler(agent)).toBe(false);
    }
  });
});

describe("pemeriksaan token di server", () => {
  const reply = (status: number, body: unknown) => mock(async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;

  test("lolos hanya bila Google menjawab success true", async () => {
    const send = reply(200, { success: true });
    expect(await verifyRecaptcha("secret-rekaan", "token", "203.0.113.7", send)).toBe(true);
    const [url, init] = (send as unknown as ReturnType<typeof mock>).mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://www.google.com/recaptcha/api/siteverify");
    expect(String(init.body)).toBe("secret=secret-rekaan&response=token&remoteip=203.0.113.7");
    expect(await verifyRecaptcha("secret-rekaan", "token", undefined, reply(200, { success: false }))).toBe(false);
    expect(await verifyRecaptcha("secret-rekaan", "token", undefined, reply(500, { success: true }))).toBe(false);
  });

  test("token kosong, bukan teks, atau galat jaringan tidak lolos", async () => {
    const send = reply(200, { success: true });
    for (const token of [undefined, null, "", 7, "x".repeat(5000)]) expect(await verifyRecaptcha("s", token, undefined, send)).toBe(false);
    expect(send).not.toHaveBeenCalled();
    const broken = mock(async () => { throw new Error("jaringan putus"); }) as unknown as typeof fetch;
    expect(await verifyRecaptcha("s", "token", undefined, broken)).toBe(false);
  });
});

describe("proxy gerbang", () => {
  const env = { ...realKeys, ...online, RECAPTCHA_GATE_ENABLED: "true" };
  const request = (path: string, init: { agent?: string; cookie?: string; method?: string } = {}) => new NextRequest(`https://asrama.example${path}`, {
    method: init.method ?? "GET",
    headers: { "user-agent": init.agent ?? "Mozilla/5.0 Chrome/130.0", ...(init.cookie ? { cookie: init.cookie } : {}) },
  });
  const passes = (response: Response) => response.headers.get("x-middleware-next") === "1";

  test("tanpa cookie diarahkan ke verifikasi membawa tujuan, tanpa cache bersama", async () => {
    const response = await gateResponse(request("/berita?kategori=pengumuman&_rsc=abc"), env);
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(`https://asrama.example/verifikasi?next=${encodeURIComponent("/berita?kategori=pengumuman")}`);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  test("cookie sah diteruskan; palsu atau kedaluwarsa diarahkan ulang", async () => {
    const good = await signHuman(cookieSecret, "gate", GATE_MAX_AGE);
    expect(passes(await gateResponse(request("/berita", { cookie: `${GATE_COOKIE}=${good}` }), env))).toBe(true);
    const old = await signHuman(cookieSecret, "gate", GATE_MAX_AGE, Date.now() - (GATE_MAX_AGE + 5) * 1000);
    expect((await gateResponse(request("/berita", { cookie: `${GATE_COOKIE}=${old}` }), env)).status).toBe(307);
    expect((await gateResponse(request("/berita", { cookie: `${GATE_COOKIE}=${good}x` }), env)).status).toBe(307);
  });

  test("berkas statis dan crawler lewat tanpa cookie", async () => {
    expect(passes(await gateResponse(request("/robots.txt"), env))).toBe(true);
    expect(passes(await gateResponse(request("/sitemap.xml"), env))).toBe(true);
    expect(passes(await gateResponse(request("/verifikasi"), env))).toBe(true);
    expect(passes(await gateResponse(request("/berita", { agent: "Googlebot/2.1" }), env))).toBe(true);
    expect(passes(await gateResponse(request("/", { agent: "WhatsApp/2.23" }), env))).toBe(true);
  });

  test("selain GET tanpa cookie ditolak 403", async () => {
    const response = await gateResponse(request("/pengaduan", { method: "POST" }), env);
    expect(response.status).toBe(403);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  test("gerbang mati atau kunci tidak lengkap: semua diteruskan", async () => {
    expect(passes(await gateResponse(request("/berita"), { ...realKeys, ...online }))).toBe(true);
    expect(passes(await gateResponse(request("/berita"), { ...online, RECAPTCHA_GATE_ENABLED: "true" }))).toBe(true);
  });
});
