import { expect, test } from "bun:test";
import { dummyHighlightsPayload } from "./dummy";
import { deadlineWib, hasHighlights, parseHighlights, parsePost } from "./parse";
import { loadHighlights } from "./source";

const post = (over: Record<string, unknown> = {}) => ({
  id: "a", platform: "INSTAGRAM", url: "https://www.instagram.com/reel/ABCdef123/", title: "Judul rekaan", thumbnail: null, sortOrder: 1, ...over,
});

test("URL postingan resmi dinormalkan dan ditandai video atau bukan", () => {
  expect(parsePost("INSTAGRAM", "https://instagram.com/p/ABCdef123?igsh=x")).toEqual({ url: "https://www.instagram.com/p/ABCdef123/", video: false });
  expect(parsePost("INSTAGRAM", "https://www.instagram.com/reel/ABCdef123/")).toEqual({ url: "https://www.instagram.com/reel/ABCdef123/", video: true });
  expect(parsePost("INSTAGRAM", "https://www.instagram.com/tv/ABCdef123")?.video).toBe(true);
  expect(parsePost("TIKTOK", "https://www.tiktok.com/@akun.rekaan/video/7400000000000000001?lang=id")).toEqual({
    url: "https://www.tiktok.com/@akun.rekaan/video/7400000000000000001", video: true,
  });
});

test("URL selain postingan resmi ditolak", () => {
  for (const [platform, url] of [
    ["INSTAGRAM", "http://www.instagram.com/p/ABCdef123/"],
    ["INSTAGRAM", "https://www.instagram.com.jahat.example/p/ABCdef123/"],
    ["INSTAGRAM", "https://www.instagram.com/akun.rekaan/"],
    ["INSTAGRAM", "https://user@www.instagram.com/p/ABCdef123/"],
    ["INSTAGRAM", "https://www.tiktok.com/@akun/video/7400000000000000001"],
    ["TIKTOK", "https://vt.tiktok.com/ZSabc123/"],
    ["TIKTOK", "https://www.tiktok.com/@akun/photo/7400000000000000001"],
    ["TIKTOK", "javascript:alert(1)"],
  ] as const) expect(parsePost(platform, url)).toBeNull();
});

test("diurutkan dengan sortOrder, dibatasi 7, id ganda dan butir rusak dibuang", () => {
  const result = parseHighlights({
    items: [
      post({ id: "c", sortOrder: 3 }), post({ id: "a", sortOrder: 1 }), post({ id: "a", sortOrder: 9 }),
      post({ id: "x", platform: "YOUTUBE" }), post({ id: "y", title: " " }), post({ id: "z", sortOrder: 1.5 }),
      post({ id: "b", sortOrder: 2 }), post({ id: "d", sortOrder: 4 }), post({ id: "e", sortOrder: 5 }), post({ id: "f", sortOrder: 6 }),
      post({ id: "g", sortOrder: 7 }), post({ id: "h", sortOrder: 8 }),
    ],
  });
  expect(result.items.map((item) => item.id)).toEqual(["a", "b", "c", "d", "e", "f", "g"]);
});

test("field slot dan source dari draf kontrak tidak membuat butir ditolak", () => {
  const result = parseHighlights({ items: [post({ id: "m", slot: 3, source: "MANUAL", sortOrder: 3 }), post({ id: "o", slot: 1, source: "AUTO", sortOrder: 1 })] });
  expect(result.items.map((item) => item.id)).toEqual(["o", "m"]);
});

test("thumbnail hanya HTTPS atau path lokal", () => {
  const thumb = (url: string) => parseHighlights({ items: [post({ thumbnail: { url, alt: "Foto" } })] }).items[0].thumbnail;
  expect(thumb("https://media.example/a.webp")).toEqual({ url: "https://media.example/a.webp", alt: "Foto" });
  expect(thumb("/asrama/dekat-1.jpg")?.url).toBe("/asrama/dekat-1.jpg");
  expect(thumb("http://media.example/a.webp")).toBeNull();
  expect(thumb("//media.example/a.webp")).toBeNull();
});

const NOW = new Date("2027-01-15T05:00:00Z");

test("kartu pendaftaran hanya dengan judul dan link HTTPS, walau tanpa postingan", () => {
  const reg = (registration: unknown) => parseHighlights({ items: [], registration }, undefined, NOW).registration;
  expect(reg({ title: "Dorm Champion", url: "https://forms.example/daftar" })).toEqual({ title: "Dorm Champion", description: null, url: "https://forms.example/daftar", closesAt: null });
  expect(reg({ title: "Dorm Champion", url: "http://forms.example/daftar" })).toBeNull();
  expect(reg({ title: "Dorm Champion", url: "javascript:alert(1)" })).toBeNull();
  expect(reg({ title: "Dorm Champion", url: "https://user:rahasia@forms.example/daftar" })).toBeNull();
  expect(reg({ url: "https://forms.example/daftar" })).toBeNull();
  expect(reg(null)).toBeNull();
});

test("closesAt: tampil sampai batasnya, disembunyikan setelah lewat atau bila tidak terbaca", () => {
  const reg = (closesAt: unknown) => parseHighlights({ registration: { title: "Dorm Champion", url: "https://forms.example/daftar", closesAt } }, undefined, NOW).registration;
  expect(reg("2027-01-31T23:59:00+07:00")?.closesAt).toBe("2027-01-31T16:59:00.000Z");
  expect(reg(null)?.closesAt).toBeNull();
  expect(reg("2027-01-15T05:00:00Z")).toBeNull();
  expect(reg("2027-01-15T11:59:00+07:00")).toBeNull();
  expect(reg("2027-01-31T23:59:00")).toBeNull();
  expect(reg("31 Januari 2027")).toBeNull();
  expect(reg(1800000000000)).toBeNull();
});

test("batas pendaftaran ditulis dalam WIB", () => {
  expect(deadlineWib("2027-01-31T16:59:00.000Z")).toBe("31 Januari 2027, pukul 23.59 WIB");
  expect(deadlineWib("2027-02-28T18:05:00.000Z")).toBe("1 Maret 2027, pukul 01.05 WIB");
});

test("section disembunyikan hanya bila postingan dan pendaftaran dua-duanya tidak ada", () => {
  const registration = { title: "Dorm Champion", url: "https://forms.example/daftar" };
  expect(hasHighlights(parseHighlights({ items: [], registration }, undefined, NOW))).toBe(true);
  expect(hasHighlights(parseHighlights({ items: [post()] }, undefined, NOW))).toBe(true);
  expect(hasHighlights(parseHighlights({ items: [], registration: { ...registration, closesAt: "2027-01-01T00:00:00Z" } }, undefined, NOW))).toBe(false);
  expect(hasHighlights(parseHighlights(null))).toBe(false);
});

test("data dummy hanya dipakai bila SOROTAN_DUMMY=true", async () => {
  expect(hasHighlights(await loadHighlights({}, NOW))).toBe(false);
  expect(hasHighlights(await loadHighlights({ SOROTAN_DUMMY: "false" }, NOW))).toBe(false);
  const dummy = await loadHighlights({ SOROTAN_DUMMY: "true" }, NOW);
  expect(dummy.items).toHaveLength(dummyHighlightsPayload.items.length);
  expect(dummy.registration?.title).toBe("Dorm Champion");
  expect(dummy.registration?.closesAt).not.toBeNull();
});

test("dummy menampilkan 7 konten, sama dengan batas API", async () => {
  expect((await loadHighlights({ SOROTAN_DUMMY: "true" }, NOW)).items).toHaveLength(7);
  expect(parseHighlights({ items: [...dummyHighlightsPayload.items, post({ id: "lebih", sortOrder: 99 })] }).items).toHaveLength(7);
});
