// Hanya nomor HP Indonesia yang jelas; teks seperti "Pos jaga" tetap teks biasa.
export function normalizeIndonesianMobile(value: string): string | null {
  if (!/^\+?[\d\s-]+$/.test(value.trim())) return null;
  const compact = value.trim().replace(/[\s-]/g, "");
  const number = compact.startsWith("08") ? `62${compact.slice(1)}` : compact.replace(/^\+/, "");
  return /^628[1-9]\d{7,10}$/.test(number) ? number : null;
}
export function reportWhatsAppUrl(contact: string): string | null {
  const number = normalizeIndonesianMobile(contact);
  return number ? `https://wa.me/${number}?text=${encodeURIComponent("Kak, saya ingin melapor terkait isu asrama.")}` : null;
}
