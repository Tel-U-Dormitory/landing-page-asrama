import type { PublicBuilding, PublicSeniorResident } from "./model";

// Urutan jabatan dari pimpinan ke anggota. Jabatan yang tidak dikenal diletakkan sebelum Anggota.
const order = ["ketum", "ketua umum", "waketum", "wakil ketua umum", "sekretaris", "bendahara", "kadep", "wakadep", "sekdep", "bendep"];

function rank(role: string) {
  const key = role.trim().toLowerCase();
  if (key === "anggota") return order.length + 1;
  const index = order.indexOf(key);
  return index === -1 ? order.length : index;
}

export function sortByRole(residents: readonly PublicSeniorResident[]) {
  return [...residents].sort((a, b) => rank(a.role) - rank(b.role) || a.name.localeCompare(b.name, "id"));
}

// Gedung yang punya profil, ditambah gedung yang sedang dipilih supaya pilihannya tetap terlihat.
export function buildingsWithProfiles(buildings: readonly PublicBuilding[], residents: readonly PublicSeniorResident[], selected?: string) {
  const filled = new Set(residents.map((resident) => resident.buildingSlug));
  return buildings.filter((building) => filled.has(building.slug) || building.slug === selected);
}
