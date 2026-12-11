import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { siteNav } from "@/components/site/nav";
import { publicSiteUrl } from "@/features/site-content/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const siteUrl = publicSiteUrl(process.env.SITE_URL, process.env.NODE_ENV);
  return [...siteNav.map(({ href }) => href), "/asrama"].map((path) => ({ url: new URL(path, siteUrl).href }));
}
