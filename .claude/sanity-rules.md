# Sanity Development Guidelines

## Schema Rules

### Required Imports

Always use Sanity TypeScript definitions:

```typescript
import { defineField, defineType, defineArrayMember } from 'sanity'
```

### Schema Structure

Every field must use `defineField`, every type must use `defineType`:

```typescript
export const mySchema = defineType({
  type: 'document',
  name: 'mySchema',
  title: 'My Schema',
  icon: SomeIcon, // Always include an icon
  fields: [
    defineField({
      name: 'title',
      title: 'Title',
      description: 'Explain what this does for content editors',
      type: 'string',
    }),
  ],
})
```

### Icons

1. First check `@sanity/icons`
2. Fall back to `lucide-react` if no suitable icon exists
3. Always use named exports

### Field Requirements

Every field must have:
- `name` (camelCase)
- `title` (Human readable)
- `description` (Explain for non-technical users)
- `type`

---

## Zone2Run Schema Locations

```
src/sanity/schemaTypes/
├── index.ts        # Schema registry
├── brand.ts, category.ts (3 levels), blogPage.ts
├── documents/      # product, productVariant, collection, page, homepageVersion
├── singletons/     # homeType, menuType, settingsType, siteSettings
├── homepage/       # Modules: hero, editorial, image, portableText, spotifyPlaylists
├── blog/, blogModules/
├── objects/        # shopify/, module/, global/, link/, hotspot/, collection/, customProductOption/, seoType
└── portableText/
```

---

## Adding a New Homepage Module

1. Create schema in `src/sanity/schemaTypes/homepage/newModule.ts`
2. Register in `src/sanity/schemaTypes/index.ts`
3. Add to the `modules` array in `documents/homepageVersion.ts`
4. Create component in `src/components/homepage/NewModule.tsx`
5. Render it in `src/components/homepage/HomePageSanity.tsx`
6. Run `bun typegen`

---

## GROQ Query Rules

### Image Projections

Don't expand images unless needed. Include hotspot when using focal point cropping:

```typescript
// Basic (no expansion)
image

// With hotspot for responsive cropping
image {
  asset-> { url, metadata },
  alt,
  hotspot
}
```

### Query Organization

Queries live in `src/sanity/lib/`:
- `getHomepage.ts` - Homepage queries
- `getProducts.ts` - Product queries
- `getCollections.ts` - Collection queries
- `getBrands.ts` - Brand queries
- `getBlog.ts` - Blog queries
- `groqUtils.ts` - Shared projections

### Naming Conventions

```typescript
// Query functions: get + Entity
export async function getProductByHandle(handle: string)
export async function getAllBrands()
export async function getHomepageData()

// Projections: entityProjection
const productProjection = `...`
const brandProjection = `...`
```

---

## Type Generation

After ANY schema change:

```bash
bun typegen
```

This regenerates `sanity.types.ts` with TypeScript definitions.

---

## Common Field Templates

### Image with Hotspot

```typescript
defineField({
  name: 'image',
  title: 'Image',
  type: 'image',
  description: 'Use the hotspot tool to set focal point for responsive cropping',
  options: { hotspot: true },
  fields: [
    defineField({
      name: 'alt',
      title: 'Alt Text',
      type: 'string',
      description: 'Describe the image for accessibility and SEO',
    }),
  ],
})
```

### Video

```typescript
defineField({
  name: 'video',
  title: 'Video',
  type: 'file',
  description: 'MP4 format recommended. Keep under 10MB for performance.',
  options: { accept: 'video/*' },
})
```

### Product Reference

```typescript
defineField({
  name: 'products',
  title: 'Products',
  type: 'array',
  of: [{ type: 'reference', to: [{ type: 'product' }] }],
  description: 'Select products to display',
})
```

### Layout Options

```typescript
defineField({
  name: 'layout',
  title: 'Layout',
  type: 'string',
  options: {
    list: [
      { title: 'Full Width', value: 'full-width' },
      { title: 'Split', value: 'split' },
    ],
    layout: 'radio',
  },
  initialValue: 'full-width',
})
```

---

## File Naming

- Schema files are camelCase and match the schema name: `heroModule.ts`, `blogPost.ts`
- Use `.ts` for schemas, `.tsx` only when the file contains JSX (previews, custom inputs)
- The component is the PascalCase version: `heroModule.ts` → `HeroModule.tsx`
