import { cache } from 'react'
import { Tool, BackendTool, Category, ToolIndexEntry } from '@/types/tool'

const BASE_URL = process.env.BACKEND_URL ?? 'https://api.fedal.xyz'
const API_KEY = process.env.API_KEY ?? ''

const headers = {
  'Content-Type': 'application/json',
  'X-API-Key': API_KEY,
}

function mapTool(tool: BackendTool): Tool {
  return {
    id: tool.id,
    name: tool.name,
    slug: tool.slug,
    url: tool.website_url,
    description: tool.description,
    longDescription: tool.long_description,
    category: tool.category,
    subcategory: tool.subcategory,
    pricing: tool.pricing_model as Tool['pricing'],
    appType: tool.app_type as Tool['appType'],
    logo: tool.logo_url,
    isFeatured: tool.is_featured,
    rating: tool.rating ? parseFloat(tool.rating) : 0,
    reviewCount: tool.review_count,
    isActive: tool.is_active,
    approvalDate: tool.approval_date,
    creationSource: tool.creation_source,
    isCreatedByCurrentUser: tool.is_created_by_current_user,
  }
}

export async function getTools(
  params?: {
    search?: string
    category?: string
    subcategory?: string
    pricing?: string
    featured?: boolean
    sort?: string
    page?: number
    page_size?: number
  },
  options?: {
    // Data-cache window in seconds. Default 1h; callers that need fresher
    // data (e.g. the homepage "Recently Added" list) can pass a shorter one.
    revalidate?: number
  },
) {
  const query = new URLSearchParams()
  if (params?.search) query.set('search', params.search)
  if (params?.category) query.set('category', params.category)
  if (params?.subcategory) query.set('subcategory', params.subcategory)
  if (params?.pricing && params.pricing !== 'all')
    query.set('pricing_model', params.pricing)
  if (params?.featured) query.set('is_featured', 'true')
  if (params?.sort) query.set('sort', params.sort)
  if (params?.page) query.set('page', String(params.page))
  if (params?.page_size) query.set('page_size', String(params.page_size))

  const res = await fetch(`${BASE_URL}/api/tools/?${query.toString()}`, {
    headers,
    next: { revalidate: options?.revalidate ?? 3600 }, // 5 min → 1 hour
  })

  if (!res.ok) throw new Error(`Failed to fetch tools: ${res.status}`)
  const data = await res.json()

  return {
    count: data.count,
    next: data.next,
    previous: data.previous,
    results: (data.results ?? []).map(mapTool),
  }
}

export async function getToolBySlug(slug: string): Promise<Tool | null> {
  const res = await fetch(`${BASE_URL}/api/tools/${slug}/`, {
    headers,
    // 5 minutes, so edits in Django admin (logo, description, category)
    // show on the tool page within minutes. This used to be 24 hours to save
    // Vercel CPU, which meant edits took up to a day to appear. Repeat
    // crawler hits are now absorbed by Cloudflare's edge cache (cache rule
    // on /tool/*), so the shorter window costs little on Hostinger.
    next: { revalidate: 300 },
  })

  if (res.status === 404) return null
  if (!res.ok) throw new Error(`Failed to fetch tool: ${res.status}`)

  const data = await res.json()
  return mapTool(data)
}

// ─── Reviews ─────────────────────────────────────────────────────────────────

export async function getReviews(params?: { tool?: string }) {
  const query = new URLSearchParams()
  if (params?.tool) query.set('tool', params.tool)

  const res = await fetch(`${BASE_URL}/api/reviews/?${query.toString()}`, {
    headers,
    next: { revalidate: 3600 }, // 5 min → 1 hour. Matches the tool page's
    // ISR window; review writes revalidate the page on demand instead.
  })

  if (!res.ok) throw new Error(`Failed to fetch reviews: ${res.status}`)
  const data = await res.json()
  return data.results ?? data
}

export async function postReview(data: {
  tool: string
  rating: number
  title: string
  body: string
}) {
  const res = await fetch(`${BASE_URL}/api/reviews/`, {
    method: 'POST',
    headers,
    body: JSON.stringify(data),
  })

  if (!res.ok) throw new Error(`Failed to post review: ${res.status}`)
  return res.json()
}

// ─── Categories ──────────────────────────────────────────────────────────────

export async function getCategories(): Promise<Category[]> {
  const res = await fetch(`${BASE_URL}/api/tools/categories/`, {
    headers,
    next: { revalidate: 3600 },
  })

  if (!res.ok) throw new Error(`Failed to fetch categories: ${res.status}`)
  const data = await res.json()
  return Array.isArray(data) ? data : (data.results ?? [])
}

// ─── All tools (paginated) ───────────────────────────────────────────────────
// Fetches every active tool by walking the paginated list endpoint.
//
// The backend caps page_size (currently 48), whatever we ask for. So the page
// count must come from the number of results actually returned, not from the
// page_size we requested — computing it as count / requested size silently
// stopped halfway through the catalog (52 of 108 pages).
//
// Pages are fetched in small batches rather than one big Promise.all, and each
// page is retried once, so a single slow or failed request doesn't take down
// the whole result.
const ALL_TOOLS_REQUESTED_PAGE_SIZE = 100
const ALL_TOOLS_CONCURRENCY = 5

async function getToolsPageWithRetry(page: number) {
  try {
    return await getTools({ page, page_size: ALL_TOOLS_REQUESTED_PAGE_SIZE })
  } catch {
    return await getTools({ page, page_size: ALL_TOOLS_REQUESTED_PAGE_SIZE })
  }
}

async function fetchAllTools(): Promise<Tool[]> {
  const firstPage = await getToolsPageWithRetry(1)
  const effectivePageSize = firstPage.results.length
  const bySlug = new Map<string, Tool>(
    firstPage.results.map((t: Tool) => [t.slug, t]),
  )

  if (effectivePageSize === 0 || !firstPage.next) {
    return Array.from(bySlug.values())
  }

  const totalPages = Math.ceil(firstPage.count / effectivePageSize)
  const remaining = Array.from({ length: totalPages - 1 }, (_, i) => i + 2)

  for (let i = 0; i < remaining.length; i += ALL_TOOLS_CONCURRENCY) {
    const batch = remaining.slice(i, i + ALL_TOOLS_CONCURRENCY)
    const pages = await Promise.all(batch.map(getToolsPageWithRetry))
    pages.forEach((page) =>
      page.results.forEach((t: Tool) => bySlug.set(t.slug, t)),
    )
  }

  // Dedupe by slug guards against records shifting between pages while we
  // paginate. Log if the total still doesn't match, so drift is visible.
  if (bySlug.size !== firstPage.count) {
    console.warn(
      `getAllTools: fetched ${bySlug.size} unique tools, backend count is ${firstPage.count}`,
    )
  }

  return Array.from(bySlug.values())
}

// The full list is used on every tool page (related tools), every listing
// page (A–Z index), the slug gate and the sitemap. Rebuilding it means
// reading and parsing ~108 cached pages (~5,000 tools) each time, which on a
// cold cache after a deploy kept the server at 100% CPU while crawlers hit
// tool pages. So keep one shared copy per server process for 5 minutes, and
// let concurrent callers wait on the same in-flight fetch.
//
// Freshness is unchanged in practice: the underlying page fetches are cached
// for an hour anyway (getTools' revalidate). A failed fetch is not kept, so
// the next call retries.
const ALL_TOOLS_TTL_MS = 300_000 // 5 min
let allToolsPromise: Promise<Tool[]> | null = null
let allToolsExpiresAt = 0

export function getAllTools(): Promise<Tool[]> {
  if (allToolsPromise && allToolsExpiresAt > Date.now()) {
    return allToolsPromise
  }
  allToolsExpiresAt = Date.now() + ALL_TOOLS_TTL_MS
  const pending = fetchAllTools().catch((err) => {
    if (allToolsPromise === pending) {
      allToolsPromise = null
      allToolsExpiresAt = 0
    }
    throw err
  })
  allToolsPromise = pending
  return pending
}

// ─── Tool index (A–Z link lists) ─────────────────────────────────────────────
// Every tool in a category (or subcategory) as name + slug, sorted A–Z.
//
// Category pages paginate in the browser, so without this list only the first
// page of tools is linked in the server HTML and the rest are reachable for
// Google through the sitemap alone. Built from getAllTools(), whose page
// fetches are already in the Data Cache (shared with the sitemap and the slug
// gate), so this adds no extra backend requests per category.
const normalise = (value?: string) => (value ?? '').trim().toLowerCase()

export async function getToolIndex(filter: {
  category: string
  subcategory?: string
}): Promise<ToolIndexEntry[]> {
  const tools = await getAllTools()
  const category = normalise(filter.category)
  const subcategory = filter.subcategory ? normalise(filter.subcategory) : null

  return tools
    .filter(
      (t) =>
        t.isActive !== false &&
        normalise(t.category) === category &&
        (subcategory === null || normalise(t.subcategory) === subcategory),
    )
    .map((t) => ({ name: t.name, slug: t.slug }))
    .sort((a, b) =>
      a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }),
    )
}

// ─── Related tools (similarity) ──────────────────────────────────────────────
// Picks related tools by what they do, not just by subcategory. Each tool's
// text is reduced to a set of word stems, and tools are scored by how many
// stems they share with the current tool (cosine overlap): the name + short
// description counts most, the long description a bit less, plus a small
// bonus for the same subcategory and category.
//
// Example: Lalal.ai now gets SplitSong, VocalRemover, Vocal Remover and
// Vocal Separator, instead of the first tools alphabetically in its
// subcategory.
//
// Built on getAllTools(), which is already in the Data Cache (shared with
// the slug gate and sitemap), so this adds no backend requests.

// Words too common in this catalogue to say anything about what a tool does.
// Includes a few stemmed forms (e.g. 'creat') so they're caught after stemming.
const RELATED_STOPWORDS = new Set([
  'about', 'across', 'advanc', 'advanced', 'after', 'algorithm', 'all',
  'allow', 'allows', 'also', 'and', 'any', 'app', 'apps', 'are', 'art',
  'artificial', 'based', 'been', 'best', 'better', 'build', 'built',
  'busines', 'business', 'but', 'can', 'content', 'creat', 'create',
  'creator', 'creators', 'design', 'designed', 'directly', 'driven', 'each',
  'easi', 'easily', 'easy', 'enabl', 'enables', 'every', 'experienc',
  'experience', 'fast', 'featur', 'feature', 'features', 'for', 'free',
  'from', 'get', 'had', 'has', 'have', 'help', 'helps', 'her', 'high', 'his',
  'how', 'ideal', 'includ', 'including', 'instant', 'instantly',
  'intelligence', 'into', 'its', 'just', 'like', 'mak', 'make', 'model',
  'models', 'more', 'most', 'new', 'not', 'offer', 'offers', 'one', 'onli',
  'online', 'other', 'our', 'out', 'own', 'platform', 'power', 'powered',
  'process', 'profession', 'professional', 'provid', 'provides', 'qualiti',
  'quality', 'quick', 'quickly', 'seconds', 'simpl', 'simple', 'smart',
  'solution', 'solutions', 'state', 'such', 'suppor', 'support', 'supports',
  'team', 'teams', 'technolog', 'technology', 'than', 'that', 'the', 'their',
  'them', 'there', 'these', 'they', 'this', 'those', 'through', 'time',
  'tool', 'tools', 'top', 'use', 'user', 'users', 'using', 'via', 'want',
  'was', 'way', 'web', 'website', 'well', 'were', 'what', 'when', 'which',
  'while', 'who', 'will', 'with', 'without', 'work', 'workflow', 'workflows',
  'you', 'your',
])

function stemWord(word: string): string {
  // Crude suffix stripping, enough to match remove/removing/removes and
  // vocal/vocals. Keeps at least 3 characters.
  const stemmed = word.replace(/(ing|ers|er|ed|es|s|e)$/, '')
  return stemmed.length >= 3 ? stemmed : word
}

function textStems(text?: string): Set<string> {
  const stems = new Set<string>()
  for (const word of (text ?? '').toLowerCase().split(/[^a-z0-9]+/)) {
    if (word.length < 3 || RELATED_STOPWORDS.has(word)) continue
    const stem = stemWord(word)
    if (!RELATED_STOPWORDS.has(stem)) stems.add(stem)
  }
  return stems
}

// Per-instance cache of each tool's stems, keyed by slug. The source text is
// stored alongside so an edited description is re-processed.
const stemCache = new Map<
  string,
  { source: string; short: Set<string>; long: Set<string> }
>()

function toolStems(tool: Tool) {
  const shortText = `${tool.name} ${tool.description ?? ''}`
  const source = `${shortText}\u0000${tool.longDescription ?? ''}`
  const cached = stemCache.get(tool.slug)
  if (cached && cached.source === source) return cached
  const entry = {
    source,
    short: textStems(shortText),
    long: textStems(tool.longDescription),
  }
  stemCache.set(tool.slug, entry)
  return entry
}

function overlap(a: Set<string>, b: Set<string>) {
  if (!a.size || !b.size) return { score: 0, shared: 0 }
  let shared = 0
  for (const s of b) if (a.has(s)) shared++
  return { score: shared / Math.sqrt(a.size * b.size), shared }
}

export async function getRelatedTools(tool: Tool, limit = 4): Promise<Tool[]> {
  const all = await getAllTools()
  const target = toolStems(tool)
  const sameText = (a?: string, b?: string) =>
    normalise(a) !== '' && normalise(a) === normalise(b)

  return all
    .filter((t) => t.slug !== tool.slug && t.isActive !== false)
    .map((t) => {
      const stems = toolStems(t)
      const short = overlap(target.short, stems.short)
      const long = overlap(target.long, stems.long)
      const score =
        short.score * 10 +
        long.score * 6 +
        (sameText(t.subcategory, tool.subcategory) ? 1.5 : 0) +
        (sameText(t.category, tool.category) ? 0.5 : 0)
      return { tool: t, score, shared: short.shared + long.shared }
    })
    .filter((s) => s.shared > 0)
    .sort(
      (a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name),
    )
    .slice(0, limit)
    .map((s) => s.tool)
}

// ─── Slug validation ─────────────────────────────────────────────────────────
// Builds the full set of real tool slugs from the paginated list endpoint via
// getAllTools(). Reuses getTools()'s cache config, so this stays capped at a
// fixed number of cache entries (currently ~108 pages) no matter how much
// invalid-slug traffic hits /tool/[slug] — unlike calling getToolBySlug()
// per-slug, which creates a new ISR cache entry for every unique slug ever
// requested, including bot-guessed ones that don't exist.
let slugCachePromise: Promise<Set<string> | null> | null = null
let slugCacheExpiresAt = 0
const SLUG_CACHE_TTL_MS = 300_000 // 5 min. Bounds how often the full
// rebuild runs (once per instance per window, not once per request) —
// matches the freshness window used elsewhere for tool-detail revalidation.

async function fetchValidSlugs(): Promise<Set<string>> {
  const tools = await getAllTools()
  return new Set<string>(tools.map((t) => t.slug))
}

export const getValidSlugs = cache(async (): Promise<Set<string> | null> => {
  if (slugCachePromise && slugCacheExpiresAt > Date.now()) {
    return slugCachePromise
  }
  slugCacheExpiresAt = Date.now() + SLUG_CACHE_TTL_MS
  slugCachePromise = fetchValidSlugs().catch((err) => {
    slugCacheExpiresAt = 0
    console.error(
      'getValidSlugs failed, falling back to unfiltered lookup:',
      err,
    )
    return null // signal failure without throwing
  })
  return slugCachePromise
})
