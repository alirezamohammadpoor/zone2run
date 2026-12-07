// lib/shopify/products.ts
import { cacheLife, cacheTag } from "next/cache";
import shopifyClient from "@/lib/client";
import type { ShopifyProduct } from "@/types/shopify";

// Shopify GraphQL Response Types
interface ShopifyMoney {
  amount: string;
  currencyCode: string;
}

interface ShopifyImage {
  url: string;
  altText: string | null;
  width?: number;
  height?: number;
}

interface ShopifySelectedOption {
  name: string;
  value: string;
}

interface ShopifyVariantNode {
  id: string;
  title: string;
  sku: string | null;
  price: ShopifyMoney;
  compareAtPrice: ShopifyMoney | null;
  availableForSale: boolean;
  quantityAvailable?: number;
  selectedOptions: ShopifySelectedOption[];
  image: ShopifyImage | null;
}

interface ShopifyCollectionNode {
  id: string;
  title: string;
  handle: string;
}

interface ShopifyProductNode {
  id: string;
  title: string;
  handle: string;
  description: string;
  vendor: string;
  productType: string;
  availableForSale: boolean;
  priceRange: {
    minVariantPrice: ShopifyMoney;
    maxVariantPrice: ShopifyMoney;
  };
  featuredImage: ShopifyImage | null;
  images: { edges: Array<{ node: ShopifyImage }> };
  variants: { edges: Array<{ node: ShopifyVariantNode }> };
  options: Array<{ name: string; values: string[] }>;
  seo: { title: string | null; description: string | null } | null;
  collections?: { edges: Array<{ node: ShopifyCollectionNode }> };
  tags: string[];
  createdAt: string;
  updatedAt: string;
  publishedAt: string;
}

interface ProductByHandleResponse {
  productByHandle: ShopifyProductNode | null;
}

interface AllProductHandlesResponse {
  products: { edges: Array<{ node: { handle: string; title: string } }> };
}

// GraphQL queries
export const GET_PRODUCT_BY_HANDLE = `
  query getProductByHandle($handle: String!, $country: CountryCode)
  @inContext(country: $country) {
    productByHandle(handle: $handle) {
      id
      title
      handle
      description
      vendor
      productType
      availableForSale
      
      priceRange {
        minVariantPrice {
          amount
          currencyCode
        }
        maxVariantPrice {
          amount
          currencyCode
        }
      }
      
      featuredImage {
        url 
        altText
        width
        height
      }
      
      images(first: 20) {
        edges {
          node {
            url
            altText
            width
            height
          }
        }
      }
      
      variants(first: 100) {
        edges {
          node {
            id
            title
            sku
            price {
              amount
              currencyCode
            }
            compareAtPrice {
              amount
              currencyCode
            }
            availableForSale
            selectedOptions {
              name
              value
            }
            image {
              url
              altText
            }
          }
        }
      }
      
      options {
        name
        values
      }
      
      seo {
        title
        description
      }
      
      collections(first: 10) {
        edges {
          node {
            id
            title
            handle
          }
        }
      }
      
      tags
      createdAt
      updatedAt
      publishedAt
    }
  }
`;

export const GET_ALL_PRODUCT_HANDLES = `
  query getAllProductHandles {
    products(first: 250) {
      edges {
        node {
          handle
          title
        }
      }
    }
  }
`;

// Transform function
const transformShopifyProduct = (product: ShopifyProductNode): ShopifyProduct => ({
  id: product.id,
  title: product.title,
  handle: product.handle,
  description: product.description,
  vendor: product.vendor,
  productType: product.productType,

  availableForSale: product.availableForSale,

  priceRange: {
    minVariantPrice: {
      amount: parseFloat(product.priceRange.minVariantPrice.amount),
      currencyCode: product.priceRange.minVariantPrice.currencyCode,
    },
    maxVariantPrice: {
      amount: parseFloat(product.priceRange.maxVariantPrice.amount),
      currencyCode: product.priceRange.maxVariantPrice.currencyCode,
    },
  },

  featuredImage: product.featuredImage
    ? {
        url: product.featuredImage.url,
        altText: product.featuredImage.altText ?? undefined,
        width: product.featuredImage.width ?? 0,
        height: product.featuredImage.height ?? 0,
      }
    : undefined,

  images: product.images.edges.map(({ node }) => ({
    url: node.url,
    altText: node.altText ?? undefined,
    width: node.width ?? 0,
    height: node.height ?? 0,
  })),

  variants: product.variants.edges.map(({ node }) => {
    const optionsMap = Object.fromEntries(
      node.selectedOptions.map((opt) => [opt.name, opt.value])
    );

    return {
      id: node.id,
      title: node.title,
      sku: node.sku ?? "",
      price: {
        amount: parseFloat(node.price.amount),
        currencyCode: node.price.currencyCode,
      },
      compareAtPrice: node.compareAtPrice
        ? {
            amount: parseFloat(node.compareAtPrice.amount),
            currencyCode: node.compareAtPrice.currencyCode,
          }
        : undefined,
      availableForSale: node.availableForSale,
      quantityAvailable: node.quantityAvailable,
      selectedOptions: node.selectedOptions,
      image: node.image
        ? {
            url: node.image.url,
            altText: node.image.altText ?? undefined,
          }
        : undefined,

      // Convenience fields
      size: optionsMap.Size,
      color: optionsMap.Color,
      material: optionsMap.Material,
    };
  }),

  options: product.options.map((option) => ({
    name: option.name,
    values: option.values,
  })),

  seo: product.seo
    ? {
        title: product.seo.title ?? "",
        description: product.seo.description ?? "",
      }
    : undefined,

  collections:
    product.collections?.edges.map(({ node }) => ({
      id: node.id,
      title: node.title,
      handle: node.handle,
    })) || [],

  tags: product.tags,

  createdAt: product.createdAt,
  updatedAt: product.updatedAt,
  publishedAt: product.publishedAt,
});

// Main functions
export async function getShopifyProductByHandle(
  handle: string,
  country?: string,
): Promise<ShopifyProduct | null> {
  const start = performance.now();
  try {
    const { productByHandle } = (await shopifyClient.request(
      GET_PRODUCT_BY_HANDLE,
      { handle, country: country || undefined }
    )) as ProductByHandleResponse;
    const duration = performance.now() - start;
    console.log(`⚡ Shopify fetch [${handle}]: ${duration.toFixed(0)}ms`);
    return productByHandle ? transformShopifyProduct(productByHandle) : null;
  } catch (error) {
    const duration = performance.now() - start;
    console.error(`❌ Shopify fetch failed [${handle}]: ${duration.toFixed(0)}ms`, error);
    return null;
  }
}

/** Cache tag for one product's live commerce data (expired by the Shopify webhook). */
export const shopifyProductTag = (handle: string) => `shopify-product:${handle}`;

/**
 * Cached Shopify price/variants/stock for the PDP.
 *
 * Uncached, this fetch was the only request-time data on the PDP, so every
 * view (bots included) resumed the page in a function: ~0.3 s Active CPU each,
 * 98% of the Hobby team's Active CPU. Cached, the whole PDP prerenders and
 * repeat views are served from the CDN without a function.
 *
 * Freshness: the Shopify products/* webhook expires the handle's tag, and
 * "hours" (revalidate 1 h) bounds staleness for inventory-only changes, which
 * Shopify doesn't send as products/update. Checkout still validates stock.
 * Failed fetches are cached for seconds only, so an outage doesn't stick.
 */
export async function getCachedShopifyProductByHandle(
  handle: string,
  country?: string,
): Promise<ShopifyProduct | null> {
  "use cache";
  cacheTag("shopify-product", shopifyProductTag(handle));
  try {
    const { productByHandle } = (await shopifyClient.request(
      GET_PRODUCT_BY_HANDLE,
      { handle, country: country || undefined }
    )) as ProductByHandleResponse;
    cacheLife("hours");
    return productByHandle ? transformShopifyProduct(productByHandle) : null;
  } catch (error) {
    console.error(`❌ Shopify fetch failed [${handle}]`, error);
    cacheLife("seconds");
    return null;
  }
}

export async function getAllShopifyHandles(): Promise<string[]> {
  try {
    const response = (await shopifyClient.request(
      GET_ALL_PRODUCT_HANDLES
    )) as AllProductHandlesResponse;
    const handles = response.products.edges.map(({ node }) => node.handle);
    console.log("🛍️ Available Shopify handles:", handles);
    return handles;
  } catch (error) {
    console.error("Error fetching Shopify handles:", error);
    return [];
  }
}
