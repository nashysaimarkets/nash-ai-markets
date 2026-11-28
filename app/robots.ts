import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    sitemap: "https://www.nashaimarkets.com/sitemap.xml",
    rules: [
      { userAgent: "*", allow: ["/", "/about", "/contact", "/help", "/pocket", "/pocket/founding", "/pricing", "/privacy", "/risk-disclaimer", "/terms"], disallow: ["/admin/", "/api/", "/auth/", "/brief", "/dashboard", "/founding-member", "/onboarding", "/preferences", "/profile", "/terminal"] },
    ],
  };
}
