import { expect, test } from "bun:test";
import { normalizeIndonesianMobile, reportWhatsAppUrl } from "./whatsapp";

test("nomor 08, 62, +62 dengan spasi atau strip menjadi nomor internasional", () => {
  for (const number of ["0812-3456-7890", "6281234567890", "+62 812 3456 7890", " 0812 3456 7890 "]) {
    expect(normalizeIndonesianMobile(number)).toBe("6281234567890");
  }
});
test("kontak bukan nomor HP Indonesia yang jelas tidak mendapat tautan", () => {
  for (const number of ["", "Pos jaga", "021-12345678", "+1 81234567890", "0812", "081234567890123", "628012345678", "08123456789 / 08129876543", "08123456789 ext 2", "https://wa.me/6281234567890"]) {
    expect(normalizeIndonesianMobile(number)).toBeNull();
    expect(reportWhatsAppUrl(number)).toBeNull();
  }
});
test("pesan WhatsApp persis dan ter-encode", () => {
  const url = new URL(reportWhatsAppUrl("081234567890")!);
  expect(url.origin + url.pathname).toBe("https://wa.me/6281234567890");
  expect(url.searchParams.get("text")).toBe("Kak, saya ingin melapor terkait isu asrama.");
});
