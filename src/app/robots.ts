import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Keep all dashboard and API routes out of search results
        disallow: ["/user/", "/doctor/", "/api/"],
      },
    ],
    sitemap: "https://www.duromstouchclinic.com/sitemap.xml",
  };
}
