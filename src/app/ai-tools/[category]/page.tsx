import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getCategories, getTools, getToolIndex } from '@/lib/api'
import { Category, Tool, ToolIndexEntry } from '@/types/tool'
import CategoryPageClient from '@/components/ai-tools/CategoryPageClient'
import { getListingContent } from '@/content/listingContent'

interface Props {
  params: Promise<{ category: string }>
}

export const revalidate = 300

export async function generateStaticParams() {
  try {
    const categories = await getCategories()
    return categories.map((cat) => ({ category: cat.slug }))
  } catch {
    // Build-time backend hiccup — fall back to fully on-demand rendering
    // for this build rather than failing the whole deploy.
    return []
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params
  const categories = await getCategories()
  const cat = categories.find((c) => c.slug === category)

  if (!cat) return { title: 'Category' }
  const content = getListingContent(cat.slug)
  return {
    title: content?.metaTitle ?? `${cat.name} AI Tools`,
    description:
      content?.metaDescription ??
      `Browse ${cat.count} AI tools in the ${cat.name} category.`,
    alternates: {
      canonical: `/ai-tools/${cat.slug}`,
    },
  }
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params

  let categories: Category[] = []
  try {
    categories = await getCategories()
  } catch {
    notFound()
  }

  const cat = categories.find((c) => c.slug === category)
  if (!cat) notFound()

  const [toolsResult, indexResult] = await Promise.allSettled([
    getTools({ category: cat.name, page_size: 12 }),
    getToolIndex({ category: cat.name }),
  ])

  const tools: { results: Tool[]; count: number } =
    toolsResult.status === 'fulfilled'
      ? toolsResult.value
      : { results: [], count: 0 }

  const toolIndex: ToolIndexEntry[] =
    indexResult.status === 'fulfilled' ? indexResult.value : []

  if (toolIndex.length === 0 && cat.count > 0) {
    console.warn(
      `Tool index empty for category "${cat.name}" (expected ${cat.count})`,
    )
  }

  return (
    <CategoryPageClient
      category={cat}
      initialTools={tools.results}
      totalCount={tools.count}
      toolIndex={toolIndex}
      content={getListingContent(cat.slug)}
    />
  )
}
