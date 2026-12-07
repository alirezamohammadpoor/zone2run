import type { Metadata, Viewport } from "next";
import "../../globals.css";
import { Suspense } from "react";
import { SanityLive } from "@/sanity/lib/live";
import HeaderServer from "@/components/HeaderServer";
import { ScrollRestoration } from "@/components/ScrollRestoration";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { FooterContent } from "@/components/Footer";
import DraftModeUI from "@/components/DraftModeUI";
import { OrganizationJsonLd } from "@/components/schemas";
import { LocaleProvider } from "@/lib/locale/LocaleContext";
import { localeToCountry } from "@/lib/locale/localeUtils";
import { SUPPORTED_LOCALES, isValidLocale } from "@/lib/locale/localeUtils";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: {
    default: "Zone2Run",
    template: "%s | Zone2Run",
  },
  description: "Purposefully Curated. Built to Perform.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export default async function MainLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // `dynamicParams = false` is not allowed with cacheComponents, so guard here:
  // a first segment that is not a real locale (e.g. "instagram.com" from a
  // scheme-less footer link) must 404 instead of rendering the catalogue under
  // a fake locale that crawlers then spider in full. proxy.ts also 410s these.
  if (!isValidLocale(locale)) notFound();
  const country = localeToCountry(locale);

  return (
    <html lang={locale}>
      <head>
        {/* DNS Prefetch - resolve domain names early */}
        <link rel="dns-prefetch" href="//cdn.sanity.io" />
        <link rel="dns-prefetch" href="//cdn.shopify.com" />

        {/* Preconnect - establish early connections to critical origins.
            No crossOrigin: <img>/<video> fetch these hosts in no-cors mode, and
            a CORS-mode preconnect is a separate socket they can't reuse. */}
        <link rel="preconnect" href="https://cdn.sanity.io" />
        <link rel="preconnect" href="https://cdn.shopify.com" />

        {/* Organization JSON-LD for SEO */}
        <OrganizationJsonLd />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-30 focus:bg-white focus:px-4 focus:py-2 focus:text-black focus:outline focus:outline-2 focus:outline-black"
        >
          Skip to main content
        </a>
        <LocaleProvider locale={locale} country={country}>
          <Suspense fallback={null}>
            <DraftModeUI />
          </Suspense>
          <SanityLive />
          <Suspense fallback={null}>
            <ScrollRestoration />
          </Suspense>
          <HeaderServer />
          <main id="main-content" className="relative" tabIndex={-1}>
            <div className="relative bg-white">
              {children}
              <FooterContent />
            </div>
          </main>
          <Analytics />
          <SpeedInsights />
        </LocaleProvider>
      </body>
    </html>
  );
}
