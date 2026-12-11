import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { publicSiteUrl } from "@/features/site-content/site-url";

// Dibaca saat request, supaya satu image bisa dipakai di staging dan produksi.
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  const siteUrl = publicSiteUrl(process.env.SITE_URL, process.env.NODE_ENV);
  return { rules: { userAgent: "*", allow: "/" }, sitemap: new URL("/sitemap.xml", siteUrl).href };
}
