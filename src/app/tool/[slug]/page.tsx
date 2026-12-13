import { notFound } from 'next/navigation'
import { Metadata } from 'next'
import {
  getToolBySlug,
  getTools,
  getReviews,
  getValidSlugs,
  getRelatedTools,
  getCategories,
} from '@/lib/api'
import { resolveToolTaxonomy } from '@/lib/toolTaxonomy'
import ToolHero from '@/components/tool/ToolHero'
import ToolDetailClient from '@/components/tool/ToolDetailClient'
import ToolStructuredData from '@/components/structured-data/ToolStructuredData'
import { Review } from '@/types/review'
import { Category, Tool } from '@/types/tool'

interface Props {
  params: Promise<{ slug: string }>
}

// ISR for tool pages. Without generateStaticParams, Next.js renders this
// dynamic-segment route on every request and ignores revalidate (the build
// table showed it as ƒ). Returning [] prerenders nothing at build time —
// each page is rendered on its first request and then served from cache.
//
// Pages refresh at most every 5 minutes (matches getToolBySlug), so admin
// edits show up quickly; Cloudflare caches the result at the edge for the
// same 5 minutes via the s-maxage header Next.js derives from this value.
// Related tools come from the hourly tool list and may lag a little longer.
// New or deleted reviews don't wait for that — the review API routes call
// revalidatePath() for the tool page after a successful write.
export const revalidate = 300

export async function generateStaticParams() {
  return []
}

// Templated description used only when the backend has neither a
// description nor a meta_description for this tool (or they're empty
// strings), so a tool page can never ship with a blank meta description.
//
// description is preferred over metaDescription: as of writing, every
// tool's meta_description in the backend is the same generic placeholder
// ("Discover AI Centralhub, your ultimate AI tools directory...") rather
// than being empty, so trusting it first means every tool page ships an
// identical, wrong description. description is the field that's actually
// populated per-tool. Revisit this ordering once the backend data is fixed.
function buildFallbackDescription(tool: Tool): string {
  const pricingLabel = tool.pricing
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
  return `${tool.name} is a ${pricingLabel} AI tool in the ${tool.category} category. Explore ${tool.name} and thousands of other AI tools on AI CentralHub.`
}

function resolveDescription(tool: Tool): string {
  return (
    tool.description?.trim() ||
    tool.metaDescription?.trim() ||
    buildFallbackDescription(tool)
  )
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params

  // No getValidSlugs() pre-check here anymore — it added a second
  // sequential await before metadata could resolve, which was slow enough
  // to push metadata onto Next's async/streamed path instead of the
  // initial HTML <head>. getToolBySlug() alone is enough: it returns null
  // on a real miss, and the page body below still does the actual 404.
  const tool = await getToolBySlug(slug)
  if (!tool) {
    return {
      title: 'AI Tool — AI CentralHub',
      description: 'Discover AI tools on AI CentralHub.',
    }
  }
  // "Features, Pricing & Alternatives" describes what every tool page
  // actually shows (description, pricing model, related tools). The old
  // "AI Tool Review" promised a review most pages don't have yet.
  return {
    title: `${tool.name}: Features, Pricing & Alternatives`,
    description: resolveDescription(tool),
    alternates: {
      canonical: `/tool/${tool.slug}`,
    },
  }
}

export default async function ToolDetailPage({ params }: Props) {
  const { slug } = await params

  // getValidSlugs() and getToolBySlug() don't depend on each other, so run
  // them in parallel instead of paying for two sequential round trips.
  const [validSlugs, tool] = await Promise.all([
    getValidSlugs(),
    getToolBySlug(slug),
  ])

  // Do NOT notFound() here. The list endpoint used to build this set can
  // exclude tools the detail endpoint still serves (e.g. inactive/incomplete
  // listings), so absence from this set is not proof a tool doesn't exist.
  // Use it only as a signal for logging/monitoring, never to block a request.
  if (validSlugs && !validSlugs.has(slug)) {
    console.warn(
      `Slug not in cached list, falling through to direct check: ${slug}`,
    )
  }

  if (!tool) notFound()

  // Reviews and related tools are independent fetches too — parallelize
  // them the same way, each keeping its own fallback-on-error behavior.
  const [reviews, relatedTools, categories] = await Promise.all([
    getReviews({ tool: String(tool.id) }).catch(() => [] as Review[]),
    // Similarity-based; falls back to the old same-subcategory query if the
    // full tool list can't be loaded.
    getRelatedTools(tool).catch(() =>
      getTools({ subcategory: tool.subcategory, page_size: 5 })
        .then((data) => data.results.filter((t: Tool) => t.slug !== slug))
        .catch(() => [] as Tool[]),
    ),
    // For breadcrumb and category links; cached for an hour.
    getCategories().catch(() => [] as Category[]),
  ])

  const taxonomy = resolveToolTaxonomy(
    categories,
    tool.category,
    tool.subcategory,
  )

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum: number, r: Review) => sum + r.rating, 0) /
        reviews.length
      : (tool.rating ?? 0)

  return (
    <>
      <ToolStructuredData tool={tool} taxonomy={taxonomy} />
      <ToolHero tool={tool} taxonomy={taxonomy} />
      <ToolDetailClient
        tool={tool}
        taxonomy={taxonomy}
        reviews={reviews}
        averageRating={averageRating}
        relatedTools={relatedTools}
      />
    </>
  )
}
