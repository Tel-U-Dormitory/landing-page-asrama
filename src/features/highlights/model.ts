// Konten "Sorotan" di beranda: postingan Instagram/TikTok pilihan dan satu kartu pendaftaran.
// Bentuk data mengikuti DRAF docs/kontrak-api-sorotan.md.
export type HighlightPlatform = "INSTAGRAM" | "TIKTOK";

export type Highlight = {
  id: string;
  platform: HighlightPlatform;
  // URL postingan asli, sudah dinormalkan.
  url: string;
  // Video (TikTok, Reel, IGTV) diberi tombol play; dibaca dari bentuk URL.
  video: boolean;
  title: string;
  thumbnail: { url: string; alt: string } | null;
  sortOrder: number;
};

// closesAt: batas pendaftaran (ISO, UTC) atau null bila tanpa batas. Setelah lewat, kartu tidak tampil.
export type HighlightRegistration = { title: string; description: string | null; url: string; closesAt: string | null };

export type Highlights = { items: readonly Highlight[]; registration: HighlightRegistration | null };

export const MAX_HIGHLIGHTS = 7;
