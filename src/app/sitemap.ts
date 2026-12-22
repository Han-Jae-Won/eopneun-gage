import type { MetadataRoute } from "next";
import { data, openSidos } from "@/lib/data";
import { SITE } from "@/lib/text";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = data.checkedOn || undefined;
  return ["/", "/rules", ...openSidos.map((s) => `/r/${s}`)].map((p) => ({ url: SITE + p, lastModified }));
}
