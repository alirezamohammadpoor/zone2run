import type { MetadataRoute } from "next";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from "@/lib/locale/localeUtils";

// AI training/answer crawlers get nothing: this is a demo store, and their
// sweeps of the catalogue were burning the Hobby team's function CPU quota.
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "meta-externalagent",
  "Amazonbot",
  "ElevenlabsCrawler",
  "ExaSearchBot",
];

// SEO-tool crawlers: Semrush alone was ~2.5K requests a day on 2026-12-04
// (Vercel counts it as a verified bot, so Bot Protection lets it through).
// They honour robots.txt, and a demo store gains nothing from them.
const SEO_TOOL_CRAWLERS = [
  "SemrushBot",
  "SiteAuditBot",
  "AhrefsBot",
  "AhrefsSiteAudit",
  "MJ12bot",
  "DotBot",
  "DataForSeoBot",
  "PetalBot",
];

// Every locale serves the same catalogue and canonicals point at
// DEFAULT_LOCALE, so crawlers only need that one. The proxy redirects
// crawlers that ignore this.
const OTHER_LOCALES = SUPPORTED_LOCALES.filter((l) => l !== DEFAULT_LOCALE).map(
  (l) => `/${l}`,
);

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://zone2run-build.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Search is an unbounded ?q= URL space, one function run per query
        disallow: [
          "/studio/",
          "/api/",
          "/order-confirmation",
          "/*/search",
          ...OTHER_LOCALES,
        ],
      },
      {
        userAgent: [...AI_CRAWLERS, ...SEO_TOOL_CRAWLERS],
        disallow: "/",
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
