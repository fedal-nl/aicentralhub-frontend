import { MetadataRoute } from 'next'
import { getAllTools, getCategories } from '@/lib/api'

export const revalidate = 86400 // 24 hours

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl =
    process.env.NEXT_PUBLIC_BASE_URL ?? 'https://ai-centralhub.com'

  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/ai-tools`,
      lastModified: new Date(),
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
      url: `${baseUrl}/news`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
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

  // Fetch categories for category + subcategory pages
  let categoryPages: MetadataRoute.Sitemap = []
  let subcategoryPages: MetadataRoute.Sitemap = []
  try {
    const categories = await getCategories()
    categoryPages = categories.map((cat) => ({
      url: `${baseUrl}/ai-tools/${cat.slug}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }))
    subcategoryPages = categories.flatMap((cat) =>
      cat.subcategories.map((sub) => ({
        url: `${baseUrl}/ai-tools/${cat.slug}/${sub.slug}`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as const,
        priority: 0.6,
      })),
    )
  } catch {
    // silently fail — static pages still included
  }

  // Fetch all tool pages. getAllTools() handles the backend's page-size cap,
  // batching and retries — see lib/api.ts.
  let toolPages: MetadataRoute.Sitemap = []
  try {
    const allResults = await getAllTools()

    toolPages = allResults.map((tool) => ({
      url: `${baseUrl}/tool/${tool.slug}`,
      lastModified: tool.approvalDate
        ? new Date(tool.approvalDate)
        : new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }))
  } catch {
    // silently fail — static pages still included
  }

  return [...staticPages, ...categoryPages, ...subcategoryPages, ...toolPages]
}
