/**
 * Crawler user-agent check for the locale proxy.
 *
 * Broader than next/server's userAgent().isBot, which only knows a fixed list
 * (no ClaudeBot, Bytespider, AhrefsBot, SemrushBot, PetalBot, ...). Matching the
 * generic tokens crawlers put in their user agent catches those too.
 */
// "bot" only counts when followed by a version slash, ";" or ")", as in
// "Googlebot/2.1" or "(compatible; DuckDuckBot)": a phone model such as
// "Cubot X30" stays a visitor. Headless browsers are not matched, so the
// Playwright e2e suite still reaches every locale.
const CRAWLER_PATTERN =
  /bot[/;)]|crawl|spider|slurp|facebookexternalhit|ia_archiver/i;

export function isCrawler(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  return CRAWLER_PATTERN.test(userAgent);
}
