import type { Photo } from "./story";

/**
 * Safely selects a photo by index from a CMS photo group.
 * Wraps modulo group length so approved minimums (3 aerial / 2 closeUps) never crash
 * consumers that reference up to 4 slots, and returns undefined when empty/unavailable.
 */
export function pickPhoto(group: readonly Photo[], index: number): Photo | undefined {
  if (!group.length) return undefined;
  const normalized = ((index % group.length) + group.length) % group.length;
  return group[normalized];
}

/**
 * Foto yang tidak cocok memenuhi layar penuh:
 * "small" terlalu kecil sehingga buram jika ditarik, "tall" potret/persegi sehingga terpotong di layar lebar.
 */
export function photoFit({ width, height }: Pick<Photo, "width" | "height">): "small" | "tall" | undefined {
  if (!width || !height) return undefined;
  if (Math.max(width, height) < 1000) return "small";
  return width / height < 1.2 ? "tall" : undefined;
}

/**
 * Maps CMS aerial (slots 0..3) and closeUps (slots 4..7) for HomeScenes.
 * Safe at minimums (3/2), larger groups (4/4+), and empty/unpublished states (0/0).
 */
export function buildScenePhotos(
  aerial: readonly Photo[],
  closeUps: readonly Photo[],
): ReadonlyArray<Photo | undefined> {
  return [
    pickPhoto(aerial, 0),
    pickPhoto(aerial, 1),
    pickPhoto(aerial, 2),
    pickPhoto(aerial, 3),
    pickPhoto(closeUps, 0),
    pickPhoto(closeUps, 1),
    pickPhoto(closeUps, 2),
    pickPhoto(closeUps, 3),
  ];
}
