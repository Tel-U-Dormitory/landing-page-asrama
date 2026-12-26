// Navigasi utama website publik. Tidak ada tautan login RESORA (FR-WEB-013 Rejected).
// Pengumuman tersedia sebagai kategori di /berita.
export const siteNav = [
  { href: "/", label: "Beranda" },
  { href: "/senior-resident", label: "Senior Resident" },
  { href: "/events", label: "Kegiatan" },
  { href: "/berita", label: "Berita" },
  { href: "/prestasi", label: "Prestasi" },
] as const;

// Pengaduan hanya masuk navigasi bila sudah aktif (features/reports/config.ts).
export function navItems(reports: boolean): readonly { href: string; label: string }[] {
  return reports ? [...siteNav, { href: "/pengaduan", label: "Pengaduan" }] : siteNav;
}

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
