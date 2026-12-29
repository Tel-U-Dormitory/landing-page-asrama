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
export const aspirationHref = "/aspirasi";

// Pengaduan hanya masuk navigasi bila sudah aktif (features/reports/config.ts).
// Header menampilkannya sebagai sorotan tersendiri, bukan butir menu biasa (site-header.tsx).
export function navItems(reports: boolean, aspirations = false): readonly { href: string; label: string }[] {
  return [...siteNav, ...(reports ? [{ href: reportHref, label: "Pengaduan" }] : []), ...(aspirations ? [{ href: aspirationHref, label: "Aspirasi" }] : [])];
}

export function splitActions(nav: readonly { href: string; label: string }[]) {
  return { reports: nav.some((item) => item.href === reportHref), aspirations: nav.some((item) => item.href === aspirationHref),
    items: nav.filter((item) => item.href !== reportHref && item.href !== aspirationHref) };
}

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}
