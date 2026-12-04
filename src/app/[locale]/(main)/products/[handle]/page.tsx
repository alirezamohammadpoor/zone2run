import type { Metadata } from "next";
import ProductGalleryClient from "@/components/product/ProductGalleryClient";
import ProductInfo from "@/components/product/ProductInfo";
import ProductForm, {
  ProductPrice,
  ProductFormFallback,
} from "@/components/product/ProductForm";
import type { ShopifyProduct } from "@/types/shopify";
import type { SanityProduct } from "@/types/sanityProduct";
import { getProductByHandle } from "@/lib/product/getProductByHandle";
import { getCachedShopifyProductByHandle } from "@/lib/shopify/products";
import { getSiteSettings } from "@/sanity/lib/getData";
import { notFound } from "next/navigation";
import RelatedProductsServer from "@/components/product/RelatedProductsServer";
import ProductEditorialImages from "@/components/product/ProductEditorialImages";
import { ProductJsonLd, BreadcrumbJsonLd } from "@/components/schemas";
import { getBreadcrumbsFromProduct } from "@/components/product/Breadcrumbs";
import { Suspense } from "react";
import { localeToCountry } from "@/lib/locale/localeUtils";
import { buildCanonicalAlternates } from "@/lib/metadata";

// Sanity content is cached (tag-invalidated via Sanity Live + webhook);
// Shopify pricing/stock is cached too (Shopify webhook + 1 h revalidate).
// The handle has no generateStaticParams, so the body still renders per request
// behind loading.tsx. Per-URL ISR would skip that render, but on 24 locales it
// trades Active CPU for ISR writes (Hobby 200K/month), so it is left off.

// Generate dynamic metadata for SEO
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}): Promise<Metadata> {
  const { locale, handle } = await params;
  const product = await getProductByHandle(handle);

  if (!product) {
    return { title: "Product Not Found | Zone2Run" };
  }

  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL || "https://zone2run-build.vercel.app";
  const url = `${baseUrl}/${locale}/products/${handle}`;
  const description =
    product.description?.replace(/<[^>]*>/g, "").slice(0, 160) ||
    `Shop ${product.title} at Zone2Run`;

  return {
    title: `${product.title} | Zone2Run`,
    description,
    alternates: buildCanonicalAlternates(`/products/${handle}`),
    openGraph: {
      title: product.title,
      description,
      url,
      siteName: "Zone2Run",
      images: product.images?.[0]?.url
        ? [
            {
              url: product.images[0].url,
              alt: product.images[0].alt || product.title,
            },
          ]
        : [],
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: product.title,
      description,
      images: product.images?.[0]?.url ? [product.images[0].url] : [],
    },
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ locale: string; handle: string }>;
}) {
  const { locale, handle } = await params;
  const country = localeToCountry(locale);

  // Shopify fetch starts immediately but is never awaited here — the Sanity
  // content renders without it and the commerce UI fills in behind Suspense
  const shopifyProductPromise = getCachedShopifyProductByHandle(handle, country);

  const [product, siteSettings] = await Promise.all([
    getProductByHandle(handle),
    getSiteSettings(),
  ]);

  if (!product) {
    notFound();
  }

  // Generate breadcrumb trail from product's category hierarchy
  const breadcrumbs = getBreadcrumbsFromProduct(product);

  return (
    <>
      {/* JSON-LD Structured Data for SEO */}
      <ProductJsonLd product={product} locale={locale} />
      <BreadcrumbJsonLd items={breadcrumbs} locale={locale} />

      <div>
        <div className="xl:flex xl:flex-row">
          <div className="relative w-full xl:w-1/2">
            {product.images?.length > 0 ? (
              <ProductGalleryClient images={product.images} />
            ) : (
              <div className="w-full relative aspect-[4/5] flex items-center justify-center bg-gray-100">
                <p className="text-gray-500">No images available</p>
              </div>
            )}
          </div>
          <ProductInfo
            product={product}
            siteSettings={siteSettings}
            shopifyId={product.shopifyId}
            priceSlot={
              <Suspense
                fallback={
                  <ProductPrice
                    shopifyProduct={null}
                    fallbackPrice={product.priceRange.minVariantPrice}
                  />
                }
              >
                <ProductPriceLive
                  promise={shopifyProductPromise}
                  fallbackPrice={product.priceRange.minVariantPrice}
                />
              </Suspense>
            }
          >
            {/* Live Shopify variants/stock stream in; cached Sanity fallback shows instantly */}
            <Suspense fallback={<ProductFormFallback product={product} />}>
              <ProductFormLive
                promise={shopifyProductPromise}
                staticProduct={product}
              />
            </Suspense>
          </ProductInfo>
        </div>
        <ProductEditorialImages editorialImages={product.editorialImages} />
      </div>
      {product.brand?.slug && (
        <Suspense fallback={null}>
          <RelatedProductsServer
            brandSlug={product.brand.slug}
            currentProductId={product._id}
            country={country}
          />
        </Suspense>
      )}
    </>
  );
}

async function ProductPriceLive({
  promise,
  fallbackPrice,
}: {
  promise: Promise<ShopifyProduct | null>;
  fallbackPrice: number;
}) {
  return (
    <ProductPrice
      shopifyProduct={await promise}
      fallbackPrice={fallbackPrice}
    />
  );
}

async function ProductFormLive({
  promise,
  staticProduct,
}: {
  promise: Promise<ShopifyProduct | null>;
  staticProduct: SanityProduct;
}) {
  return (
    <ProductForm staticProduct={staticProduct} shopifyProduct={await promise} />
  );
}
