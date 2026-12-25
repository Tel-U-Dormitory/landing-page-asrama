import { describe, expect, test } from "bun:test";
import { photoFit } from "./photo-helpers";

describe("photoFit", () => {
  test("foto mendatar yang cukup besar boleh memenuhi layar", () => {
    expect(photoFit({ width: 1920, height: 1080 })).toBeUndefined();
  });
  test("foto potret dan persegi ditampilkan utuh", () => {
    expect(photoFit({ width: 773, height: 1600 })).toBe("tall");
    expect(photoFit({ width: 1200, height: 1200 })).toBe("tall");
  });
  test("foto kecil tidak ditarik memenuhi layar", () => {
    expect(photoFit({ width: 246, height: 174 })).toBe("small");
  });
  test("ukuran tidak diketahui memakai tampilan biasa", () => {
    expect(photoFit({})).toBeUndefined();
  });
});
