import { type PortableTextModule } from "../../../sanity.types";
import PortableTextRenderer from "@/components/PortableTextRenderer";
import LocaleLink from "@/components/LocaleLink";
import Image from "next/image";
import ProductGrid from "@/components/ProductGrid";
import {
  CAROUSEL_CARD_SIZES,
  GRID_COL_SIZES,
  SPLIT_GRID_SIZES,
} from "@/lib/utils/gridSizes";
import ProductCarousel from "@/components/ProductCarousel";
import { getBlurProps } from "@/lib/utils/imageProps";
import type { CardProduct } from "@/types/cardProduct";

interface ContentModuleProps {
  contentModule: PortableTextModule;
  products?: CardProduct[];
}

// Section spacing for consistent margins between modules
const SECTION_SPACING = "my-8 md:my-12 xl:my-16";

// Shared text content renderer
function TextContent({ module }: { module: PortableTextModule }) {
  return (
    <div
      className={`${module.maxWidth || "max-w-4xl"} ${module.textAlign || "text-left"}`}
    >
      {module.title && <h2 className="text-sm mb-4">{module.title}</h2>}
      {module.content && (
        <PortableTextRenderer
          value={module.content}
          className="text-xs w-full xl:w-grid-col"
        />
      )}
      {module.link && (
        <LocaleLink
          href={module.link}
          className="text-xs mt-2 flex items-center cursor-pointer underline"
        >
          {module.linkText}
          <svg
            aria-hidden="true"
            viewBox="0 0 5 8"
            className="w-3 h-3 ml-1 mt-0.25 text-black"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M0.707107 7.70711L0 7L3.14645 3.85355L0 0.707107L0.707107 0L4.56066 3.85355L0.707107 7.70711Z"
              fill="currentColor"
            />
          </svg>
        </LocaleLink>
      )}
      {module.source && (
        <p className="text-xs text-gray-500 mt-2">{module.source}</p>
      )}
    </div>
  );
}

// Shared media renderer (image or video)
function MediaContent({ module }: { module: PortableTextModule }) {
  if (module.mediaType === "video" && module.video) {
    const video = module.video as { asset?: { url?: string } };
    if (!video.asset?.url) return null;

    return (
      <div className="flex justify-center relative overflow-hidden w-full">
        <div className="w-full xl:w-grid-col aspect-[4/5] relative bg-gray-100">
          <video
            src={video.asset.url}
            className="absolute inset-0 w-full h-full object-cover"
            autoPlay
            muted
            loop
            playsInline
          />
        </div>
      </div>
    );
  }

  if (module.mediaType === "image" && module.image) {
    const hotspot = module.image.hotspot;
    const objectPosition =
      hotspot?.x !== undefined && hotspot?.y !== undefined
        ? `${hotspot.x * 100}% ${hotspot.y * 100}%`
        : "center center";

    const imageWithLqip = module.image as {
      asset?: { url?: string; metadata?: { lqip?: string } };
      alt?: string;
    };

    return (
      <div className="flex justify-center relative overflow-hidden w-full">
        <div className="w-full xl:w-grid-col aspect-[4/5] relative">
          <Image
            src={imageWithLqip.asset?.url || ""}
            alt={module.image.alt || module.title || "Content image"}
            fill
            className="object-cover"
            style={{ objectPosition }}
            sizes="(min-width: 1920px) 19vw, (min-width: 1280px) 24vw, 100vw"
            {...getBlurProps(imageWithLqip)}
          />
        </div>
      </div>
    );
  }

  return null;
}

// Shared products renderer (grid or carousel)
function ProductsContent({
  module,
  products,
  isSplit = false,
}: {
  module: PortableTextModule;
  products: CardProduct[];
  isSplit?: boolean;
}) {
  const mobileDisplayType = module.displayType || "horizontal";
  const desktopDisplayType = module.displayTypeDesktop || mobileDisplayType;
  const hasDifferentLayouts = mobileDisplayType !== desktopDisplayType;

  const containerClass = isSplit
    ? "w-full flex-shrink-0"
    : "w-full";

  const renderHeader = () =>
    (module.featuredHeading || module.featuredButtonText) && (
      <div className="flex justify-between items-center mb-4">
        {module.featuredHeading && (
          <h2 className="text-black text-sm overflow-hidden min-w-0">{module.featuredHeading}</h2>
        )}
        {module.featuredButtonText && (
          <LocaleLink
            href={module.featuredButtonLink || "/products"}
            className="text-black text-xs hover:underline cursor-pointer whitespace-nowrap flex-shrink-0"
          >
            {module.featuredButtonText}
          </LocaleLink>
        )}
      </div>
    );

  const renderGrid = () => (
    <ProductGrid
      products={products}
      count={
        module.productCount && module.productCount > 0
          ? module.productCount
          : undefined
      }
      columns={isSplit ? "2" : "site"}
      sizes={isSplit ? SPLIT_GRID_SIZES : GRID_COL_SIZES}
    />
  );

  const renderHorizontal = () => (
    <ProductCarousel
      products={products}
      cardClassName="w-carousel-card"
      sizes={CAROUSEL_CARD_SIZES}
    />
  );

  // Same layout for both breakpoints
  if (!hasDifferentLayouts) {
    return (
      <div className={containerClass}>
        {renderHeader()}
        {mobileDisplayType === "grid" ? renderGrid() : renderHorizontal()}
      </div>
    );
  }

  // Different layouts per breakpoint
  return (
    <div className={containerClass}>
      {renderHeader()}
      <div className="block xl:hidden">
        {mobileDisplayType === "grid" ? renderGrid() : renderHorizontal()}
      </div>
      <div className="hidden xl:block">
        {desktopDisplayType === "grid" ? renderGrid() : renderHorizontal()}
      </div>
    </div>
  );
}

// Two-column split layout wrapper (left = media/products, right = text)
function TwoColumnLayout({
  left,
  right,
}: {
  left: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <div className={`w-full px-2 ${SECTION_SPACING}`}>
      {/* Stacked below xl; on the site grid from xl: text spans the leading
          columns, products the last 2 so each card sits on one column. */}
      <div className="flex flex-col gap-8 xl:grid xl:grid-cols-4 3xl:grid-cols-5 xl:gap-x-2 xl:gap-y-0 xl:items-center">
        <div className="xl:col-span-2 3xl:col-span-3">{left}</div>
        <div className="xl:col-span-2 flex items-center">{right}</div>
      </div>
    </div>
  );
}

export default function ContentModuleComponent({
  contentModule,
  products,
}: ContentModuleProps) {
  const contentType = contentModule.contentType || "text-only";
  const productsWithImages = products || [];

  // Layout 1: Text Only
  if (contentType === "text-only") {
    return (
      <div className={`w-full px-2 ${SECTION_SPACING}`}>
        <TextContent module={contentModule} />
      </div>
    );
  }

  // Layout 2: Products Only
  if (contentType === "products-only") {
    return (
      <div className={`w-full px-2 ${SECTION_SPACING}`}>
        <ProductsContent module={contentModule} products={productsWithImages} />
      </div>
    );
  }

  // Layout 3: Media + Text (centered media, text underneath)
  if (contentType === "media-text") {
    return (
      <div className={`w-full px-2 ${SECTION_SPACING} flex flex-col items-center`}>
        <MediaContent module={contentModule} />
        <div className="mt-4">
          <TextContent module={contentModule} />
        </div>
      </div>
    );
  }

  // Layout 4: Products + Text (products left, text right)
  if (contentType === "products-text") {
    return (
      <TwoColumnLayout
        left={<TextContent module={contentModule} />}
        right={
          <ProductsContent
            module={contentModule}
            products={productsWithImages}
            isSplit
          />
        }
      />
    );
  }

  // Fallback for legacy content types (backwards compatibility)
  // Maps old values to new layouts
  if (contentType === "text-with-media") {
    return (
      <div className={`w-full px-2 ${SECTION_SPACING} flex flex-col items-center`}>
        <MediaContent module={contentModule} />
        <div className="mt-4">
          <TextContent module={contentModule} />
        </div>
      </div>
    );
  }

  if (contentType === "text-with-products") {
    return (
      <TwoColumnLayout
        left={<TextContent module={contentModule} />}
        right={
          <ProductsContent
            module={contentModule}
            products={productsWithImages}
            isSplit
          />
        }
      />
    );
  }

  if (contentType === "media-with-products") {
    // Legacy: render as media + text (no products)
    return (
      <div className={`w-full px-2 ${SECTION_SPACING} flex flex-col items-center`}>
        <MediaContent module={contentModule} />
        <div className="mt-4">
          <TextContent module={contentModule} />
        </div>
      </div>
    );
  }

  // Final fallback: text only
  return (
    <div className={`w-full px-2 ${SECTION_SPACING}`}>
      <TextContent module={contentModule} />
    </div>
  );
}
