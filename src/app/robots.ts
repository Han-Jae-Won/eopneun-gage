import type { MetadataRoute } from "next";
import { SITE } from "@/lib/text";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: ["/", "/api/card"], disallow: ["/api/named", "/api/still", "/api/calendar"] }, sitemap: `${SITE}/sitemap.xml` };
}
