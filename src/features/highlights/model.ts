// Konten "Sorotan" di beranda: postingan Instagram/TikTok pilihan dan satu kartu pendaftaran.
// Bentuk data mengikuti docs/kontrak-api-sorotan.md.
export type HighlightPlatform = "INSTAGRAM" | "TIKTOK";

export type HighlightImage = { url: string; alt: string };

export type Highlight = {
  id: string;
  platform: HighlightPlatform;
  // URL postingan asli, sudah dinormalkan.
  url: string;
  // Video (TikTok, Reel, IGTV) diberi tombol play; dibaca dari bentuk URL.
  video: boolean;
  title: string;
  thumbnail: HighlightImage | null;
  sortOrder: number;
};

// closesAt: batas pendaftaran (ISO, UTC). closed dihitung saat halaman dimuat di server; kartu yang sudah
// ditutup masih tampil REGISTRATION_GRACE_MS, lalu hilang.
export type HighlightRegistration = { title: string; description: string | null; poster: HighlightImage | null; url: string; closesAt: string; closed: boolean };
export const REGISTRATION_GRACE_MS = 24 * 60 * 60 * 1000;

export type Highlights = { items: readonly Highlight[]; registration: HighlightRegistration | null };

export const MAX_HIGHLIGHTS = 7;
