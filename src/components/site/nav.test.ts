import { expect, test } from "bun:test";
import { reportConfig } from "@/features/reports/config";
import { isActive, navItems, siteNav, splitReport } from "./nav";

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
  expect(splitReport(navItems(true))).toEqual({ reports: true, items: [...siteNav] });
  expect(splitReport(navItems(false))).toEqual({ reports: false, items: [...siteNav] });
});
