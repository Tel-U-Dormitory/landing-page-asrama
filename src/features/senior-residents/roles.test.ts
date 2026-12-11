import { expect, test } from "bun:test";
import { buildingsWithProfiles, sortByRole } from "./roles";

const resident = (name: string, role: string, buildingSlug = "gedung-a") => ({ slug: name, name, role, buildingSlug, buildingName: "Gedung A", periodLabel: "SR 14" });

test("profil diurutkan dari pimpinan ke anggota", () => {
  const sorted = sortByRole([resident("a", "Anggota"), resident("b", "Kadep"), resident("c", "Duta"), resident("d", "Ketum"), resident("e", "Sekretaris")]);
  expect(sorted.map((item) => item.role)).toEqual(["Ketum", "Sekretaris", "Kadep", "Duta", "Anggota"]);
});

test("hanya gedung berprofil dan gedung terpilih yang ditawarkan", () => {
  const buildings = ["gedung-a", "gedung-b", "gedung-c"].map((slug) => ({ slug, name: slug }));
  const slugs = buildingsWithProfiles(buildings, [resident("a", "Ketum")], "gedung-c").map((item) => item.slug);
  expect(slugs).toEqual(["gedung-a", "gedung-c"]);
});
