// Aturan gerbang yang tidak bergantung pada Next, supaya mudah dites.

// Tujuan setelah verifikasi hanya boleh path di situs ini (cegah open redirect).
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "/";
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return "/";
  try {
    const base = "https://situs.invalid";
    const url = new URL(value, base);
    if (url.origin !== base) return "/";
    // Jangan kembali ke halaman verifikasi sendiri.
    if (url.pathname === "/verifikasi" || url.pathname.startsWith("/verifikasi/")) return "/";
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return "/";
  }
}

// Jalur yang tidak pernah diperiksa: berkas statis, metadata untuk mesin pencari,
// tanda hidup, dan halaman verifikasinya sendiri.
const openPaths = ["/robots.txt", "/sitemap.xml", "/favicon.ico", "/icon.png", "/healthz", "/manifest.webmanifest"];
const openPrefixes = ["/_next/", "/verifikasi", "/.well-known/"];
const assetExtension = /\.(?:png|jpe?g|gif|webp|avif|svg|ico|bmp|woff2?|ttf|otf|css|js|mjs|map|txt|xml|json|webmanifest|mp4|webm|pdf)$/i;

export function isOpenPath(pathname: string) {
  return openPaths.includes(pathname) || openPrefixes.some((prefix) => pathname.startsWith(prefix)) || assetExtension.test(pathname);
}

// Crawler mesin pencari dan pengambil pratinjau link, dikenali dari User-Agent (keputusan pemilik proyek).
const crawlers = /googlebot|google-inspectiontool|googleother|storebot-google|adsbot-google|mediapartners-google|bingbot|bingpreview|msnbot|duckduckbot|yandex(?:bot|images)|baiduspider|slurp|applebot|petalbot|facebookexternalhit|facebookcatalog|meta-externalagent|whatsapp|telegrambot|twitterbot|linkedinbot|slackbot|slack-imgproxy|discordbot|skypeuripreview|pinterest|redditbot|embedly|vkshare|line\/|kakaotalk-scrap/i;

export function isCrawler(userAgent: string | null | undefined) {
  return Boolean(userAgent && crawlers.test(userAgent));
}
