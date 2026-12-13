import { Tool } from '@/types/tool'
import type { ToolTaxonomy } from '@/lib/toolTaxonomy'

interface Props {
  tool: Tool
  taxonomy: ToolTaxonomy
}

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://ai-centralhub.com'

// JSON-LD is written into a <script> tag, so '<' must be escaped: tool names
// and descriptions come from submissions, and a value containing
// "</script>" would otherwise close the tag and inject markup.
const toJsonLd = (data: object) =>
  JSON.stringify(data).replace(/</g, '\\u003c')

export default function ToolStructuredData({ tool, taxonomy }: Props) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: tool.name,
    url: tool.url,
    description: tool.description,
    applicationCategory: 'AIApplication',
    operatingSystem: tool.appType === 'app' ? 'Android, iOS' : 'Web',
    // Google requires offers.price. Only free and freemium tools have a
    // known price (a $0 plan); for paid, trial and contact-for-pricing tools
    // we don't store a price, so the offer is left out rather than shipped
    // without one.
    ...(tool.pricing === 'free' || tool.pricing === 'freemium'
      ? {
          offers: {
            '@type': 'Offer',
            price: '0',
            priceCurrency: 'USD',
            availability: 'https://schema.org/OnlineOnly',
            description: tool.pricing === 'free' ? 'Free' : 'Free plan available',
          },
        }
      : {}),
    ...(tool.rating && tool.reviewCount && tool.reviewCount > 0
      ? {
          aggregateRating: {
            '@type': 'AggregateRating',
            ratingValue: tool.rating.toFixed(1),
            reviewCount: tool.reviewCount,
            bestRating: '5',
            worstRating: '1',
          },
        }
      : {}),
    ...(tool.logo ? { image: tool.logo } : {}),
  }

  // Breadcrumb trail matching the one shown on the page, so Google can show
  // "AI Tools › Audio › Music" under the result instead of the bare URL.
  const trail = [
    { name: 'AI Tools', href: '/ai-tools' },
    ...(taxonomy.category ? [taxonomy.category] : []),
    ...(taxonomy.subcategory &&
    taxonomy.subcategory.name !== taxonomy.category?.name
      ? [taxonomy.subcategory]
      : []),
    { name: tool.name, href: `/tool/${tool.slug}` },
  ]

  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${BASE_URL}${item.href}`,
    })),
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(schema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJsonLd(breadcrumbs) }}
      />
    </>
  )
}
