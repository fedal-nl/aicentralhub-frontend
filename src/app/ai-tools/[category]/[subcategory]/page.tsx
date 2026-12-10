import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import { getCategories, getTools, getToolIndex } from '@/lib/api'
import { Tool, ToolIndexEntry } from '@/types/tool'
import SubcategoryPageClient from '@/components/ai-tools/SubcategoryPageClient'
import { getListingContent } from '@/content/listingContent'

interface Props {
  params: Promise<{ category: string; subcategory: string }>
}

export const revalidate = 300

export async function generateStaticParams() {
  try {
    const categories = await getCategories()
    return categories.flatMap((cat) =>
      cat.subcategories.map((sub) => ({
        category: cat.slug,
        subcategory: sub.slug,
      })),
    )
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category, subcategory } = await params
  const categories = await getCategories()
  const cat = categories.find((c) => c.slug === category)
  const sub = cat?.subcategories.find((s) => s.slug === subcategory)

  if (!cat || !sub) return { title: 'Subcategory' }
  const content = getListingContent(cat.slug, sub.slug)
  return {
    title: content?.metaTitle ?? `${sub.name} AI Tools — ${cat.name}`,
    description:
      content?.metaDescription ?? `Browse ${sub.count} AI tools in ${sub.name}.`,
    alternates: {
      canonical: `/ai-tools/${cat.slug}/${sub.slug}`,
    },
  }
}

export default async function SubcategoryPage({ params }: Props) {
  const { category, subcategory } = await params

  const categories = await getCategories()
  const cat = categories.find((c) => c.slug === category)
  if (!cat) notFound()

  const sub = cat.subcategories.find((s) => s.slug === subcategory)
  if (!sub) notFound()

  const [toolsResult, indexResult] = await Promise.allSettled([
    getTools({
      category: cat.name,
      subcategory: sub.name,
      page_size: 24,
    }),
    getToolIndex({ category: cat.name, subcategory: sub.name }),
  ])

  const tools: { results: Tool[]; count: number } =
    toolsResult.status === 'fulfilled'
      ? toolsResult.value
      : { results: [], count: 0 }

  const toolIndex: ToolIndexEntry[] =
    indexResult.status === 'fulfilled' ? indexResult.value : []

  if (toolIndex.length === 0 && sub.count > 0) {
    console.warn(
      `Tool index empty for subcategory "${cat.name} > ${sub.name}" (expected ${sub.count})`,
    )
  }

  return (
    <SubcategoryPageClient
      cat={cat}
      subcategory={sub}
      initialTools={tools.results}
      totalCount={tools.count}
      toolIndex={toolIndex}
      content={getListingContent(cat.slug, sub.slug)}
    />
  )
}
