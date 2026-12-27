// Navigasi utama website publik. Tidak ada tautan login RESORA (FR-WEB-013 Rejected).
// Pengumuman tersedia sebagai kategori di /berita.
export const siteNav = [
  { href: "/", label: "Beranda" },
  { href: "/senior-resident", label: "Senior Resident" },
  { href: "/events", label: "Kegiatan" },
  { href: "/berita", label: "Berita" },
  { href: "/prestasi", label: "Prestasi" },
] as const;

export const reportHref = "/pengaduan";

// Pengaduan hanya masuk navigasi bila sudah aktif (features/reports/config.ts).
// Header menampilkannya sebagai sorotan tersendiri, bukan butir menu biasa (site-header.tsx).
export function navItems(reports: boolean): readonly { href: string; label: string }[] {
  return reports ? [...siteNav, { href: reportHref, label: "Pengaduan" }] : siteNav;
}

export function splitReport(nav: readonly { href: string; label: string }[]) {
  return { reports: nav.some((item) => item.href === reportHref), items: nav.filter((item) => item.href !== reportHref) };
}

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
