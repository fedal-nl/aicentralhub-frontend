import { MetadataRoute } from 'next'
import { getAllTools, getCategories } from '@/lib/api'
import { Tool } from '@/types/tool'

export const revalidate = 86400 // 24 hours

// lastModified should only change when a page's content changes. Listing
// pages (home, /ai-tools, categories, subcategories) change when a tool is
// approved into them, so they use the newest approvalDate among their tools.
// When no date is known the field is left out rather than set to "now":
// a date that changes on every rebuild tells Google nothing.
const normalise = (value?: string) => (value ?? '').trim().toLowerCase()

function parseDate(value?: string): Date | undefined {
  if (!value) return undefined
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? undefined : date
}

function newer(current: Date | undefined, next: Date): Date {
  return current && current >= next ? current : next
}

function latestApprovalDates(tools: Tool[]) {
  const byCategory = new Map<string, Date>()
  const bySubcategory = new Map<string, Date>()
  let overall: Date | undefined

  for (const tool of tools) {
    const date = parseDate(tool.approvalDate)
    if (!date) continue
    const category = normalise(tool.category)
    const subcategoryKey = `${category}/${normalise(tool.subcategory)}`
    byCategory.set(category, newer(byCategory.get(category), date))
    bySubcategory.set(
      subcategoryKey,
      newer(bySubcategory.get(subcategoryKey), date),
    )
    overall = newer(overall, date)
  }

  return { byCategory, bySubcategory, overall }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ?? 'https://ai-centralhub.com'

  // getAllTools() handles the backend's page-size cap, batching and retries
  // (see lib/api.ts). Either fetch can fail without dropping the other.
  const [categoriesResult, toolsResult] = await Promise.allSettled([
    getCategories(),
    getAllTools(),
  ])
  const categories =
    categoriesResult.status === 'fulfilled' ? categoriesResult.value : []
  const tools = (
    toolsResult.status === 'fulfilled' ? toolsResult.value : []
  ).filter((tool) => tool.isActive !== false)

  const latest = latestApprovalDates(tools)

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: latest.overall,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/ai-tools`,
      lastModified: latest.overall,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/featured-tools`,
      lastModified: new Date('2026-08-03'),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/categories`,
      lastModified: new Date('2026-08-03'),
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date('2026-08-03'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date('2026-08-03'),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: `${baseUrl}/submit-tool`,
      lastModified: new Date('2026-12-13'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      // News articles come from the daily RSS scrape, so the page really
      // does change every day.
      url: `${baseUrl}/news`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date('2026-12-26'),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/privacy-policy`,
      lastModified: new Date('2026-08-03'),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/cookies-policy`,
      lastModified: new Date('2026-08-03'),
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ]

  // Tools carry category/subcategory display names; listing URLs use slugs.
  const categoryPages: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${baseUrl}/ai-tools/${cat.slug}`,
    lastModified: latest.byCategory.get(normalise(cat.name)),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }))

  const subcategoryPages: MetadataRoute.Sitemap = categories.flatMap((cat) =>
    cat.subcategories.map((sub) => ({
      url: `${baseUrl}/ai-tools/${cat.slug}/${sub.slug}`,
      lastModified: latest.bySubcategory.get(
        `${normalise(cat.name)}/${normalise(sub.name)}`,
      ),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
  )

  const toolPages: MetadataRoute.Sitemap = tools.map((tool) => ({
    url: `${baseUrl}/tool/${tool.slug}`,
    lastModified: parseDate(tool.approvalDate),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }))

  return [...staticPages, ...categoryPages, ...subcategoryPages, ...toolPages]
}
