import type { MetadataRoute } from "next";
import { data, openSidos } from "@/lib/data";
import { REGIONS } from "@/lib/regions";
import { SITE } from "@/lib/text";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = data.checkedOn || undefined;
  return ["/", "/rules", ...openSidos.map((s) => `/r/${s}`), ...REGIONS.map((r) => `/q/${r.slug}`)].map((p) => ({ url: SITE + p, lastModified }));
}
