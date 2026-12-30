import { expect, test } from "bun:test";
import { choosePhoto, compressedDimensions, PHOTO_INPUT_BYTES, validateEvidence, VIDEO_BYTES } from "./evidence";
const photo = { type: "image/jpeg", size: 1000 };
const video = { type: "video/quicktime", size: VIDEO_BYTES };
test("batas masukan 25MB, video 100MB, maksimal satu video dan lima berkas", () => {
  expect(validateEvidence([{ ...photo, size: PHOTO_INPUT_BYTES }, video, photo, photo, photo])).toBeNull();
  expect(validateEvidence([{ ...photo, size: PHOTO_INPUT_BYTES + 1 }])).toContain("25 MB");
  expect(validateEvidence([{ ...video, size: VIDEO_BYTES + 1 }])).toContain("100 MB");
  expect(validateEvidence([video, { ...video, type: "video/mp4" }])).toContain("1 video");
  expect(validateEvidence(Array(6).fill(photo))).toContain("5 berkas");
  expect(validateEvidence([{ ...photo, type: "video/webm" }])).toContain("MP4");
  expect(validateEvidence([{ ...photo, size: 0 }])).toContain("kosong");
});
test("kompresi mempertahankan rasio, sisi 2048 tanpa memperbesar foto kecil", () => {
  expect(compressedDimensions(4000, 3000)).toEqual({ width: 2048, height: 1536 });
  expect(compressedDimensions(1000, 3000)).toEqual({ width: 683, height: 2048 });
  expect(compressedDimensions(100, 200)).toEqual({ width: 100, height: 200 });
});
test("hasil lebih besar, gagal, atau encoder tidak WebP memakai asli; batas akhir 10MB", () => {
  const original = new Blob([new Uint8Array(1000)], { type: "image/jpeg" });
  const smaller = new Blob([new Uint8Array(500)], { type: "image/webp" });
  expect(choosePhoto(original, smaller)).toBe(smaller);
  for (const result of [null, new Blob([new Uint8Array(2000)], { type: "image/webp" }), new Blob([new Uint8Array(500)], { type: "image/png" })]) expect(choosePhoto(original, result)).toBe(original);
  const tooLarge = new Blob([new Uint8Array(11 * 1024 * 1024)], { type: "image/jpeg" });
  expect(() => choosePhoto(tooLarge, null)).toThrow("10 MB");
  expect(choosePhoto(tooLarge, smaller)).toBe(smaller);
});
