import { expect, test } from "bun:test";
import { deadlineWib, hasHighlights, parseHighlights, parsePost } from "./parse";
import { createCmsRepositories } from "@/features/public-content/cms-client";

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

test("thumbnail hanya HTTPS", () => {
  const thumb = (url: string) => parseHighlights({ items: [post({ thumbnail: { url, alt: "Foto" } })] }).items[0].thumbnail;
  expect(thumb("https://media.example/a.webp")).toEqual({ url: "https://media.example/a.webp", alt: "Foto" });
  for (const url of ["http://media.example/a.webp", "//media.example/a.webp", "/asrama/dekat-1.jpg"]) expect(thumb(url)).toBeNull();
});

const NOW = new Date("2027-01-15T05:00:00Z");

const form = { title: "Dorm Champion", url: "https://forms.example/daftar?usp=x", closesAt: "2027-01-31T16:59:00.000Z" };
const reg = (over: Record<string, unknown>, now = NOW) => parseHighlights({ items: [], registration: { ...form, ...over } }, undefined, now).registration;

test("kartu pendaftaran hanya dengan judul, link HTTPS, dan batas, walau tanpa postingan", () => {
  expect(reg({ poster: { url: "https://media.example/p.webp", alt: "Poster" } })).toEqual({
    ...form, description: null, poster: { url: "https://media.example/p.webp", alt: "Poster" }, closed: false,
  });
  expect(reg({ poster: null })?.poster).toBeNull();
  for (const url of ["http://forms.example/daftar", "javascript:alert(1)", "https://user:rahasia@forms.example/daftar"]) expect(reg({ url })).toBeNull();
  expect(reg({ title: undefined })).toBeNull();
  for (const closesAt of [null, undefined, "2027-01-31T23:59:00", "31 Januari 2027", 1800000000000]) expect(reg({ closesAt })).toBeNull();
  expect(parseHighlights({ items: [], registration: null }).registration).toBeNull();
});

test("kartu ditutup tepat di closesAt dan hilang tepat 24 jam sesudahnya", () => {
  const close = Date.parse(form.closesAt);
  const day = 24 * 60 * 60 * 1000;
  const at = (ms: number) => reg({ closesAt: "2027-01-31T23:59:00+07:00" }, new Date(close + ms));
  expect(at(-1)?.closed).toBe(false);
  expect(at(0)?.closed).toBe(true);
  expect(at(day - 1)?.closed).toBe(true);
  expect(at(day)).toBeNull();
});

test("batas pendaftaran ditulis dalam WIB", () => {
  expect(deadlineWib("2027-01-31T16:59:00.000Z")).toBe("31 Januari 2027, pukul 23.59 WIB");
  expect(deadlineWib("2027-02-28T18:05:00.000Z")).toBe("1 Maret 2027, pukul 01.05 WIB");
});

test("section disembunyikan hanya bila postingan dan pendaftaran dua-duanya tidak ada", () => {
  expect(hasHighlights(parseHighlights({ items: [], registration: form }, undefined, NOW))).toBe(true);
  expect(hasHighlights(parseHighlights({ items: [post()] }, undefined, NOW))).toBe(true);
  expect(hasHighlights(parseHighlights({ items: [], registration: { ...form, closesAt: "2027-01-01T00:00:00Z" } }, undefined, NOW))).toBe(false);
  expect(hasHighlights(parseHighlights(null))).toBe(false);
});

test("dibaca dari /highlights, dan jawaban gagal menjadi galat, bukan data contoh", async () => {
  const urls: string[] = [];
  const source = (response: Response) => createCmsRepositories(() => "https://resora.example/api/v1/public/cms", async (url) => {
    urls.push(url);
    return response;
  }).highlights;
  const result = await source(Response.json({ items: [post()], registration: form })).get(NOW);
  expect(urls).toEqual(["https://resora.example/api/v1/public/cms/highlights"]);
  expect([result.items.length, result.registration?.title]).toEqual([1, "Dorm Champion"]);
  for (const response of [new Response("", { status: 404 }), Response.json({ code: "CMS_UNAVAILABLE" }, { status: 503 }), new Response("<html>"), Response.json({})])
    await expect(source(response).get(NOW)).rejects.toThrow();
});
