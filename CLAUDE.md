@AGENTS.md

# Zone2Run

Premium headless e-commerce for running apparel. Sanity CMS + Shopify + Next.js.

**Market**: Scandinavian | **Currency**: SEK | **VAT**: 25% included
**Production URL**: https://zone2run-build.vercel.app

## Tech Stack

| Tech        | Version                | Role                          |
| ----------- | ---------------------- | ----------------------------- |
| Next.js     | 16.3                   | App Router, Cache Components  |
| React       | 19.2                   | UI                            |
| Sanity      | 6.9                    | CMS, visual editing           |
| next-sanity | 13.3                   | Sanity ↔ Next integration     |
| Shopify     | Storefront API 2025-10 | Commerce backend (`src/lib/client.ts`) |
| Zustand     | 5                      | Client state (cart)           |
| Tailwind    | 3.4                    | Styling                       |
| Bun         | -                      | Package manager               |

## Architecture

```
Shopify → Webhooks → Sanity → GROQ → Next.js → Browser
                                           ↓
                                    Shopify Checkout
```

Shopify owns inventory, pricing, checkout. Sanity owns enriched content, editorial, images. Webhooks sync products/collections and drive tag-based cache invalidation.

## Commands

```bash
bun dev              # Dev server (portless, Turbopack)
bun run build        # Production build
bun build:analyze    # Bundle analysis
bun lint             # ESLint
bun run test         # Vitest
bun test:e2e         # Playwright
bun typegen          # Regenerate Sanity types (REQUIRED after schema changes)
```

## Directory Map

```
src/
├── app/
│   ├── [locale]/(main)/      # Storefront: page.tsx, products/[handle], mens/, womens/,
│   │                         # brands/[slug], collections/[slug], blog/, search/
│   ├── (studio)/studio/      # Sanity Studio
│   ├── api/                  # shopify-product-webhook, sync-existing-products,
│   │                         # revalidate, draft, disable-draft
│   └── sitemap.ts, robots.ts
├── components/               # Header + HeaderServer, ProductCard, CartModal,
│                             # homepage/, product/, menumodal/, schemas/ (JSON-LD)
├── sanity/lib/               # Data fetching: getData.ts barrel, get*.ts, groqUtils.ts, live.ts
├── sanity/schemaTypes/       # product, brand, category (3 levels), homepage/, documents/
├── lib/                      # client.ts (Shopify), shopify/, cart/store.ts, webhook/, image-loader.ts
├── hooks/                    # useClientSearch etc.
└── types/                    # sanityProduct.ts, cardProduct.ts, ...
```

## Key Patterns

- **Server Components by default.** Add `"use client"` explicitly to any component using Zustand, hooks, event handlers or browser APIs, even if its parent is already a client boundary.
- **Data fetching** lives in `src/sanity/lib/`. Import through the barrel: `import { getSanityProductByHandle } from "@/sanity/lib/getData"`. `sanityFetch` and `SanityLive` are exported from `src/sanity/lib/live.ts`.
- **GROQ projections** are shared from `groqUtils.ts` (`PRODUCT_CORE_PROJECTION`, `PRODUCT_VARIANTS_PROJECTION`) in three weights: PDP full, PLP lean, CARD minimal. Compute derived data (sizes) in GROQ, not JS.
- **Cart** (`src/lib/cart/store.ts`): optimistic UI, background Shopify sync, persisted to localStorage `"cart-storage"`. Always use selectors: `useCartStore((s) => s.items)`, never `useCartStore()`.
- **Images**: `src/lib/image-loader.ts` sends `next/image` to Shopify (`width`) and Sanity (`w`, `q`, `auto=format`, `fit=max`) CDNs; no Vercel Image Optimization. Other hosts pass through unresized, so add a branch before using a new image host. Use LQIP from `metadata.lqip`, `priority` on the first image, `sizes` matching Tailwind breakpoints.
- **Prefer CSS over state** for hover UI (`group-hover/card`), and `next/dynamic` with `ssr: false` for heavy client-only parts (carousels, FocusLock).

### Caching and Invalidation (Cache Components)

`cacheComponents: true` + `partialPrefetching: true` (next.config.js). Every route prerenders a static shell; request-bound content streams in behind Suspense.

- **Data layer**: every getter in `src/sanity/lib/` (and search) is a `"use cache"` function. `sanityFetch` tags each cached query with next-sanity's per-query sync tags plus a coarse `"sanity-content"` tag.
- **Invalidation is event-driven, not time-based** (next-sanity pins cached queries to a 1y cacheLife):
  - `SanityLive` expires sync tags while a browser is connected.
  - `/api/revalidate` (Sanity webhook) expires `"sanity-content"`. Header data has its own `"header-data"` tag (getCachedHeaderData), expired for header-relevant content types.
- **Streamed commerce on the PDP**: cached Sanity content renders in the shell; the live Shopify fetch starts in the page body but is awaited only inside Suspense leaves whose fallbacks are the components' own null-states (`src/app/[locale]/(main)/products/[handle]/page.tsx`).
- **URL params are URL data**: never `await params`/`searchParams` at the top of a page with unenumerated segments. Push the promise into a Suspense-wrapped child (see genderRouteHelpers `*Route` wrappers) or rely on a loading.tsx boundary. Locale is enumerated via generateStaticParams and is fine to await.
- **Client URL state**: use `useClientSearch` (src/hooks/useClientSearch.ts) for filter/sort/limit; render-time `useSearchParams()` suspends the subtree into its fallback. Hooks used only in event handlers should read `window.location` at event time.
- **`React.cache()`** is only for request-scoped dedupe of deliberately uncached reads (e.g. per-request Shopify lookups rendered twice). `"use cache"` getters already dedupe Sanity data.
- **instant() regression suite**: e2e/instant-navigation.spec.ts locks shell expectations. Run with `EXPOSE_TESTING_API=1` at build and test time.

### Loading States

Routes keyed by URL params use `loading.tsx` as the shell boundary (products/[handle], brands/[slug], collections/[slug], blog post, mens/, womens/), e.g. `<div className="min-h-screen" />`. Fully static routes don't need one. No spinners inside components.

## Domain

- **Categories**: 3 levels under gender, `/mens/clothing/tops/t-shirts`. Auto-assigned by the webhook from Shopify `productType`. URL `/mens/` maps to DB value `"mens"` (note the s).
- **Homepage modules** (swappable `homepageVersion` documents): heroModule, editorialModule, imageModule, portableTextModule (4 layouts), spotifyPlaylistsModule.
- **Webhook** `/api/shopify-product-webhook`, logic in `src/lib/webhook/` (productProcessor, collectionProcessor, brandMatcher, deduplication, documentIds): validate signature, dedupe (5-min in-memory cache, doesn't survive deploys), extract gender/category/brand, upload images to Sanity, create/update docs. Sanity then calls `/api/revalidate`.
- **Search** (`src/app/[locale]/(main)/search/`): GROQ `score()` with `boost()` (title 3, handle 2, vendor 1.5, tags 1), `?q=&limit=` URL state, SearchModal shows products, brands, collections.

## Environment Variables

```bash
NEXT_PUBLIC_SANITY_PROJECT_ID, NEXT_PUBLIC_SANITY_DATASET, SANITY_API_READ_TOKEN (server)
NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN, NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN, SHOPIFY_ADMIN_API_TOKEN (server)
NEXT_PUBLIC_SITE_URL, SANITY_PREVIEW_SECRET, SANITY_REVALIDATE_SECRET
```

## Common Tasks

**Add homepage module**: schema in `src/sanity/schemaTypes/homepage/` → register in `schemaTypes/index.ts` → add to the modules array in `documents/homepageVersion.ts` and `singletons/homeType.ts` → component in `src/components/homepage/` → add to the switch in `HomePageSanity.tsx` → `bun typegen`.

**Add product field** (type safety cascade): schema `product.ts` → webhook if Shopify-synced → projection in `groqUtils.ts` → update the hand-written types (`sanityProduct.ts`, `cardProduct.ts`, PLP types; `bun typegen` only updates `sanity.types.ts`) → components → `bun run build`.

**Sanity schema work**: follow `.claude/sanity-rules.md` (defineType/defineField, icons, descriptions).

**Debug sync**: Vercel logs → Functions → shopify-product-webhook; Sanity Studio Vision; manual re-sync `curl -X POST <site>/api/sync-existing-products`.

## Project Conventions

- **Naming**: components PascalCase, utilities camelCase, directories kebab-case, Sanity schemas camelCase.
- **Modules** follow the webhook/ layout: `index.ts` barrel, `types.ts`, one file per processor, shared utilities. Extract a component, hook or utility once it repeats 3+ times.
- **Accessibility (WCAG 2.1 AA)**: modals use FocusLock + `inert` on the rest of the page + Escape to close (see CartModal); skip link lives in `[locale]/(main)/layout.tsx`; native `<a>`/`<button>`, never `div[onClick]`; touch targets 44×44; alt text from data (`image.alt || product.title`), never empty.
- **SEO**: every `generateMetadata` sets an absolute canonical through `buildCanonicalAlternates(path)` in `src/lib/metadata.ts` (all locales canonicalise to the default locale, no hreflang) plus openGraph url. Sitemap in `src/app/sitemap.ts` dedupes category paths with a Set. JSON-LD components in `src/components/schemas/`.
- **Sanity CLI** (`bun typegen`) needs Node ≥22.12 in PATH.

## Git Workflow

`feature/*` → `staging` → `main`. One focused change per PR, PR into staging.

- Commit format `type: short description (#PR)`, types feat, perf, fix, refactor, chore, docs, `a11y+perf`. Example: `perf: lazy-load Embla carousel + fix image sizes delivery (#128)`.
- Never use emojis, never add "Claude Code" or Co-Authored-By attribution, never skip the type prefix.
- PR body: `## Summary` (bullets, bold key changes, file count, "Build passes") and `## Test plan` (checkboxes, `bun run build` last).
- Staging → main: bump version in `package.json`, commit `chore: bump version to X.Y.Z`, PR titled `vX.Y.Z: key feature` with release notes. Never squash staging → main, never force push main/staging.

## Plan Mode

Make the plan extremely concise, sacrifice grammar for concision. End with a list of unresolved questions, if any.

## Keeping This File Accurate

When a correction recurs or a pattern changes, update the relevant section here (not a log) in a separate `docs:` commit. Check paths and versions against the code before adding them.
