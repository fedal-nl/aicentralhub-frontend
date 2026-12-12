import { Category } from '@/types/tool'

// Links to a tool's category and subcategory listing pages, resolved from
// the live category list (names on a tool are display names, the listing
// URLs use slugs). Either part is omitted when it can't be matched, so the
// page still renders with plain text instead of a broken link.
export interface TaxonomyLink {
  name: string
  href: string
}

export interface ToolTaxonomy {
  category?: TaxonomyLink
  subcategory?: TaxonomyLink
}

const normalise = (value?: string) => (value ?? '').trim().toLowerCase()

export function resolveToolTaxonomy(
  categories: Category[],
  categoryName?: string,
  subcategoryName?: string,
): ToolTaxonomy {
  const cat = categories.find(
    (c) => normalise(c.name) === normalise(categoryName),
  )
  if (!cat) return {}

  const sub = cat.subcategories.find(
    (s) => normalise(s.name) === normalise(subcategoryName),
  )

  return {
    category: { name: cat.name, href: `/ai-tools/${cat.slug}` },
    ...(sub
      ? {
          subcategory: {
            name: sub.name,
            href: `/ai-tools/${cat.slug}/${sub.slug}`,
          },
        }
      : {}),
  }
}
