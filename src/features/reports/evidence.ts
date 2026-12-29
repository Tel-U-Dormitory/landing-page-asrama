import { sanitizeVideo } from "./video-metadata";
export const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const VIDEO_TYPES = ["video/mp4", "video/quicktime"];
export const EVIDENCE_ACCEPT = [...PHOTO_TYPES, ...VIDEO_TYPES].join(",");
export const MAX_FILES = 5;
export const PHOTO_INPUT_BYTES = 25 * 1024 * 1024;
export const PHOTO_BYTES = 10 * 1024 * 1024;
export const VIDEO_BYTES = 100 * 1024 * 1024;
export const isVideo = (file: Pick<File, "type">) => VIDEO_TYPES.includes(file.type);

export function validateEvidence(files: readonly Pick<File, "type" | "size">[]): string | null {
  if (files.length > MAX_FILES) return "Pilih maksimal 5 berkas, termasuk paling banyak 1 video.";
  if (files.filter(isVideo).length > 1) return "Pilih paling banyak 1 video per laporan.";
  for (const file of files) {
    if (![...PHOTO_TYPES, ...VIDEO_TYPES].includes(file.type)) return "Pakai foto JPEG, PNG, WebP atau video MP4, MOV.";
    if (file.size <= 0) return "Berkas kosong. Pilih berkas lain, ya.";
    if (file.size > (isVideo(file) ? VIDEO_BYTES : PHOTO_INPUT_BYTES)) return isVideo(file)
      ? "Video maksimal 100 MB." : "Foto masukan maksimal 25 MB agar bisa diproses di HP.";
  }
  return null;
}
export function compressedDimensions(width: number, height: number) {
  const scale = Math.min(1, 2048 / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}
export function choosePhoto(original: Blob, compressed: Blob | null): Blob {
  const chosen = compressed?.type === "image/webp" && compressed.size > 0 && compressed.size < original.size ? compressed : original;
  if (chosen.size > PHOTO_BYTES) throw new Error("Foto masih lebih dari 10 MB setelah diproses. Pilih foto lebih kecil, ya.");
  return chosen;
}
// Pola CMS: canvas WebP 2048px, kualitas 0.85. Orientasi EXIF diterapkan oleh decoder.
// Satu foto diproses tiap giliran; bitmap dan canvas dilepas setelah selesai.
export async function compressPhoto(file: File): Promise<Blob> {
  let bitmap: ImageBitmap | undefined;
  let canvas: HTMLCanvasElement | undefined;
  let compressed: Blob | null = null;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const dimensions = compressedDimensions(bitmap.width, bitmap.height);
    canvas = document.createElement("canvas");
    canvas.width = dimensions.width; canvas.height = dimensions.height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    context.drawImage(bitmap, 0, 0, dimensions.width, dimensions.height);
    compressed = await new Promise<Blob | null>((resolve) => canvas!.toBlob(resolve, "image/webp", .85));
  } catch { /* Browser gagal memproses: gunakan asli bila masih dalam batas server. */ }
  finally { bitmap?.close(); if (canvas) { canvas.width = 0; canvas.height = 0; } }
  return choosePhoto(file, compressed);
}
export async function prepareEvidence(file: File) {
  const problem = validateEvidence([file]);
  if (problem) throw new Error(problem);
  return isVideo(file) ? sanitizeVideo(file) : compressPhoto(file);
}
