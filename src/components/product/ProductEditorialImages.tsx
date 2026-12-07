"use client";

import React, { useRef, useCallback } from "react";
import { CAROUSEL_CARD_SIZES } from "@/lib/utils/gridSizes";
import Image from "next/image";
import { urlFor } from "@/sanity/lib/image";

export type EditorialImage = {
  _key: string;
  image: {
    asset: {
      _id: string;
      url: string;
    };
    alt?: string;
  };
  caption?: string;
};

interface ProductEditorialImagesProps {
  editorialImages?: EditorialImage[];
}

export default function ProductEditorialImages({
  editorialImages,
}: ProductEditorialImagesProps) {
  if (!editorialImages || editorialImages.length === 0) {
    return null;
  }

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollBy = useCallback((direction: 1 | -1) => {
    const container = scrollRef.current;
    if (!container) return;
    const slideWidth = container.firstElementChild?.firstElementChild?.clientWidth ?? container.clientWidth * 0.7;
    container.scrollBy({ left: direction * (slideWidth + 8), behavior: "smooth" });
  }, []);

  return (
    <div className="px-2 my-8 md:my-12 xl:my-16 w-full">
      <div
        ref={scrollRef}
        className="overflow-x-auto snap-x snap-mandatory scroll-px-2 scrollbar-hide -mx-2 px-2"
        tabIndex={0}
        role="group"
        aria-label="Editorial images carousel"
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") { e.preventDefault(); scrollBy(-1); }
          if (e.key === "ArrowRight") { e.preventDefault(); scrollBy(1); }
        }}
      >
        <div className="flex gap-2">
          {editorialImages.map((item) => {
            const imageUrl = item.image?.asset?.url;
            if (!imageUrl) return null;

            return (
              <div
                key={item._key}
                className="w-carousel-card aspect-[4/5] relative snap-start"
              >
                <Image
                  src={urlFor(item.image).url()}
                  alt={item.image.alt || item.caption || "Editorial image"}
                  fill
                  className="object-cover"
                  sizes={CAROUSEL_CARD_SIZES}
                  draggable={false}
                />
                {item.caption && (
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white p-2 text-sm">
                    {item.caption}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
