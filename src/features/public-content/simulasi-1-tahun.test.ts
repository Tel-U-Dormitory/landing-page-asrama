import { describe, expect, test } from "bun:test";
import { createCmsRepositories } from "./cms-client";
import { lastPage, pageNumbers } from "./pagination";

// Volume satu tahun operasional. Semua data rekaan dan dibuat di memori.
const VOLUME = { BERITA: 214, DOKUMENTASI: 118, PENGUMUMAN: 132, PRESTASI: 76, EVENT: 150, GEDUNG: 18, SR: 180 };
const DAY = 86_400_000;
const at = (i: number) => new Date(Date.parse("2026-12-24T09:00:00+07:00") - i * DAY).toISOString();
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

const contents = (["BERITA", "DOKUMENTASI", "PENGUMUMAN", "PRESTASI"] as const).flatMap((kind) =>
  range(VOLUME[kind]).map((i) => ({
    slug: `${kind.toLowerCase()}-${i + 1}`,
    section: kind === "PRESTASI" ? "PRESTASI" : "ARTIKEL",
    category: kind === "PRESTASI" ? null : kind,
    title: `${kind} ${i + 1}`,
    summary: "Ringkasan rekaan.",
    publishedAt: at(i),
    updatedAt: at(i),
    coverImage: null,
  })),
);
const events = range(VOLUME.EVENT).map((i) => ({ slug: `kegiatan-${i + 1}`, title: `Kegiatan ${i + 1}`, summary: null, startsAt: at(i), coverImage: null }));
const buildings = range(VOLUME.GEDUNG).map((i) => ({ slug: `gedung-${i + 1}`, name: `Gedung ${i + 1}`, campusCode: null, officialName: null, group: null, sortOrder: i }));
const residents = range(VOLUME.SR).map((i) => ({ slug: `sr-${i + 1}`, name: `SR ${i + 1}`, role: "Anggota", buildingSlug: `gedung-${(i % 18) + 1}`, buildingName: `Gedung ${(i % 18) + 1}`, periodLabel: "2026/2027" }));

const repositories = createCmsRepositories(
  () => "http://cms.test/api/v1/public/cms",
  async (url) => {
    const { pathname, searchParams: query } = new URL(url);
    const kind = pathname.split("/").at(-1);
    const page = Number(query.get("page") ?? 1);
    const pageSize = Number(query.get("pageSize") ?? 12);
    const paged = (all: unknown[]) => Response.json({ items: all.slice((page - 1) * pageSize, page * pageSize), page, pageSize, total: all.length });
    if (kind === "contents") {
      const categories = (query.get("categories") ?? query.get("category"))?.split(",");
      return paged(contents.filter((c) => c.section === query.get("section") && (!categories || categories.includes(String(c.category)))));
    }
    if (kind === "events") return paged(events);
    if (kind === "buildings") return Response.json({ items: buildings });
    if (kind === "senior-residents") return Response.json({ items: residents.filter((r) => !query.get("building") || r.buildingSlug === query.get("building")) });
    return new Response(null, { status: 404 });
  },
);

async function readAll(list: (page: number) => Promise<{ items: readonly { slug?: string }[]; total: number; pageSize: number }>) {
  const first = await list(1);
  const slugs = first.items.map((item) => item.slug);
  for (let page = 2; page <= lastPage(first); page++) slugs.push(...(await list(page)).items.map((item) => item.slug));
  return { total: first.total, slugs };
}

describe("simulasi 1 tahun operasional", () => {
  const sources = [
    ["berita dan dokumentasi", VOLUME.BERITA + VOLUME.DOKUMENTASI, (page: number) => repositories.news.list({ page })],
    ["pengumuman", VOLUME.PENGUMUMAN, (page: number) => repositories.announcements.list({ page })],
    ["prestasi", VOLUME.PRESTASI, (page: number) => repositories.achievements.list({ page })],
    ["kegiatan", VOLUME.EVENT, (page: number) => repositories.events.listPage!({ page })],
  ] as const;

  test.each(sources)("semua halaman %s terbaca tanpa dobel", async (_name, total, list) => {
    const result = await readAll(list);
    expect(result.total).toBe(total);
    expect(result.slugs).toHaveLength(total);
    expect(new Set(result.slugs).size).toBe(total);
  });

  test("direktori 18 gedung dan 180 SR, termasuk filter gedung", async () => {
    expect(await repositories.buildings.list()).toHaveLength(VOLUME.GEDUNG);
    expect(await repositories.seniorResidents.list()).toHaveLength(VOLUME.SR);
    expect(await repositories.seniorResidents.list("gedung-1")).toHaveLength(10);
    expect(await repositories.seniorResidents.list("../admin")).toEqual([]);
  });

  test("penomoran halaman tetap ringkas di arsip panjang", () => {
    expect(pageNumbers(14, 28)).toEqual([1, null, 13, 14, 15, null, 28]);
  });
});
