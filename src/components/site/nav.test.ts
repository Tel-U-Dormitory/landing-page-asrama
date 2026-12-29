import { expect, test } from "bun:test";
import { reportConfig } from "@/features/reports/config";
import { isActive, navItems, siteNav, splitActions } from "./nav";

test("navigasi publik tidak memuat tautan login RESORA (FR-WEB-013 Rejected)", () => {
  for (const { href } of siteNav) {
    expect(href.startsWith("/")).toBe(true);
    expect(href).not.toMatch(/login|resora|cms/i);
  }
});

test("penanda halaman aktif", () => {
  expect(isActive("/", "/")).toBe(true);
  expect(isActive("/events/simulasi-kegiatan", "/events")).toBe(true);
  expect(isActive("/events", "/")).toBe(false);
  expect(isActive("/events", "/senior-resident")).toBe(false);
});

test("akses tur asrama berasal dari halaman publik, di luar menu utama", () => {
  expect(siteNav.map(({ href }) => String(href))).not.toContain("/asrama");
});

test("menu Pengaduan hanya muncul bila rahasia dan kontak darurat terisi", () => {
  expect(reportConfig({})).toBeUndefined();
  expect(reportConfig({ REPORTS_SHARED_SECRET: "x", REPORTS_EMERGENCY_CONTACT: " " })).toBeUndefined();
  expect(reportConfig({ REPORTS_SHARED_SECRET: "x", REPORTS_EMERGENCY_CONTACT: "Pos jaga" })).toBeDefined();
  expect(navItems(false).map((item) => item.href)).not.toContain("/pengaduan");
  expect(navItems(true).at(-1)?.href).toBe("/pengaduan");
});

test("pengaduan disorot terpisah di header, tidak dobel dengan butir menu biasa", () => {
  expect(splitActions(navItems(true))).toEqual({ reports: true, aspirations: false, items: [...siteNav] });
  expect(splitActions(navItems(false))).toEqual({ reports: false, aspirations: false, items: [...siteNav] });
});

test("aspirasi aktif dengan rahasia saja; menu memisahkan kedua kartu pada semua kombinasi", async () => {
  const { aspirationEnabled } = await import("@/features/aspirations/config");
  expect(aspirationEnabled({})).toBe(false);
  expect(aspirationEnabled({ REPORTS_SHARED_SECRET: " " })).toBe(false);
  expect(aspirationEnabled({ REPORTS_SHARED_SECRET: "rekaan" })).toBe(true);
  for (const reports of [false, true]) for (const aspirations of [false, true]) {
    const nav = navItems(reports, aspirations);
    expect(nav.some((item) => item.href === "/pengaduan")).toBe(reports);
    expect(nav.some((item) => item.href === "/aspirasi")).toBe(aspirations);
    expect(splitActions(nav)).toEqual({ reports, aspirations, items: [...siteNav] });
  }
});
