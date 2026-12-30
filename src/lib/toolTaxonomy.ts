import { Category } from '@/types/tool'
import {
  getListingContent,
  LISTING_COMPARISON_ID,
  LISTING_GUIDE_ID,
} from '@/content/listingContent'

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
  // Link to the subcategory's guide (comparison, buying guide, FAQs), only
  // for subcategories with editorial content that sets `toolPageLink`.
  guide?: TaxonomyLink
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

  const subHref = sub ? `/ai-tools/${cat.slug}/${sub.slug}` : undefined
  const content = sub ? getListingContent(cat.slug, sub.slug) : undefined
  const guideLabel = content?.toolPageLink
  // Jump straight to the comparison table, or to the guide when the listing
  // has no table.
  const guideAnchor = content?.comparison
    ? `#${LISTING_COMPARISON_ID}`
    : content?.guide || content?.faqs?.length
      ? `#${LISTING_GUIDE_ID}`
      : ''

  return {
    category: { name: cat.name, href: `/ai-tools/${cat.slug}` },
    ...(sub && subHref
      ? { subcategory: { name: sub.name, href: subHref } }
      : {}),
    ...(guideLabel && subHref
      ? { guide: { name: guideLabel, href: `${subHref}${guideAnchor}` } }
      : {}),
  }
}
