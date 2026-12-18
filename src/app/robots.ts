import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/hero-lab", "/onboarding", "/connect-whatsapp"],
    },
    sitemap: "https://tharo.tech/sitemap.xml",
  };
}
