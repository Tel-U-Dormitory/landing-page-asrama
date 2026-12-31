// DATA DUMMY untuk mengerjakan tampilan sebelum API Sorotan ada. Semua URL dan teks rekaan.
// Hanya dipakai bila SOROTAN_DUMMY=true (source.ts); jangan dinyalakan di web online.
// 7 butir, sama dengan batas API, supaya carousel berputar tanpa ujung.
export const dummyHighlightsPayload = {
  items: [
    {
      id: "dummy-1", platform: "INSTAGRAM", sortOrder: 1,
      url: "https://www.instagram.com/p/DUMMYpost01/",
      title: "Contoh: suasana malam keakraban penghuni baru",
      thumbnail: { url: "/asrama/dekat-1.jpg", alt: "Jalan setapak di antara gedung asrama" },
    },
    {
      id: "dummy-2", platform: "TIKTOK", sortOrder: 2,
      url: "https://www.tiktok.com/@contoh.asrama/video/7400000000000000001",
      title: "Contoh: tur singkat kamar asrama putri",
      thumbnail: { url: "/asrama/dekat-2.jpg", alt: "Gedung asrama dengan pohon berbunga" },
    },
    {
      id: "dummy-3", platform: "INSTAGRAM", sortOrder: 3,
      url: "https://www.instagram.com/reel/DUMMYreel02/",
      title: "Contoh: kerja bakti bersama Senior Resident di seluruh gedung asrama",
      thumbnail: { url: "/asrama/udara-1.jpg", alt: "Gedung asrama dilihat dari udara" },
    },
    {
      id: "dummy-4", platform: "TIKTOK", sortOrder: 4,
      url: "https://www.tiktok.com/@contoh.asrama/video/7400000000000000002",
      title: "Contoh: persiapan lomba antargedung",
      thumbnail: { url: "/asrama/dekat-3.jpg", alt: "Area asrama sore hari" },
    },
    {
      id: "dummy-5", platform: "INSTAGRAM", sortOrder: 5,
      url: "https://www.instagram.com/p/DUMMYpost03/",
      title: "Contoh: pemenang Dorm Champion tahun lalu",
      thumbnail: { url: "/asrama/udara-2.jpg", alt: "Kompleks asrama dari udara" },
    },
    {
      id: "dummy-6", platform: "TIKTOK", sortOrder: 6,
      url: "https://www.tiktok.com/@contoh.asrama/video/7400000000000000003",
      title: "Contoh: sehari bersama Senior Resident",
      thumbnail: { url: "/asrama/dekat-4.jpg", alt: "Halaman depan gedung asrama" },
    },
    {
      id: "dummy-7", platform: "INSTAGRAM", sortOrder: 7,
      url: "https://www.instagram.com/reel/DUMMYreel04/",
      title: "Contoh: senam pagi penghuni asrama",
      thumbnail: { url: "/asrama/udara-3.jpg", alt: "Lapangan asrama dari udara" },
    },
  ],
  registration: {
    title: "Dorm Champion",
    description: "Contoh teks: pendaftaran dibuka untuk semua penghuni. Tunjukkan bakatmu dan wakili gedungmu.",
    url: "https://example.com/daftar-dorm-champion",
    closesAt: "2027-01-31T23:59:00+07:00",
  },
};
