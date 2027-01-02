import { unstable_cache } from 'next/cache'
import { NewsArticle, NewsHeadline } from '@/types/news'
import { parseRssXml } from '@/lib/parseRss'

const BASE_URL = process.env.BACKEND_URL ?? 'https://api.fedal.xyz'
const API_KEY = process.env.API_KEY ?? ''

interface NewsSourceConfig {
  slug: string
  name: string
  // true = the feed only contains AI news, so its articles aren't filtered
  aiFeed?: boolean
}

const NEWS_SOURCES: NewsSourceConfig[] = [
  { slug: 'techcrunch-feed', name: 'TechCrunch' },
  { slug: 'venturebeat-feed', name: 'VentureBeat' },
  { slug: 'theverge-feed', name: 'The Verge' },
  { slug: 'technologyreview', name: 'MIT Tech Review' },
  { slug: 'the-decoder-feed', name: 'The Decoder', aiFeed: true },
  { slug: 'arstechnica-ai-feed', name: 'Ars Technica AI', aiFeed: true },
]

// How many days back to look for a scrape. Matches the 7-day article filter
// below, so one or more missed scrape runs don't empty the page (it went
// blank on 2026-12-01 when the backend last scraped on 11-28 and we only
// looked back 3 days).
const MAX_LOOKBACK_DAYS = 7

// Words that mark an article as AI news. Whole words only, so "ai" doesn't
// match inside words like "said" or "chair".
const AI_TERMS =
  /\b(ai|a\.i|agi|artificial intelligence|machine learning|neural networks?|llms?|large language models?|chatbots?|deepfakes?|openai|chatgpt|gpt-\d[\w.]*|anthropic|claude|gemini|deepmind|copilot|grok|xai|mistral|deepseek|qwen|midjourney|perplexity|hugging face)\b/i

// TechCrunch, The Verge, MIT Tech Review and VentureBeat send all their
// stories, not only AI. Checks the title and the source's own categories, not
// the description: many unrelated stories mention AI there in passing.
function isAiArticle(article: NewsArticle): boolean {
  return (
    AI_TERMS.test(article.title) ||
    article.categories.some((category) => AI_TERMS.test(category))
  )
}

const getDateString = (daysAgo: number = 0): string => {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toISOString().split('T')[0]
}

async function fetchSource(source: NewsSourceConfig): Promise<NewsArticle[]> {
  let serverError = false

  // Try today, then each previous day up to MAX_LOOKBACK_DAYS;
  // use the first successful response
  for (let daysAgo = 0; daysAgo <= MAX_LOOKBACK_DAYS; daysAgo++) {
    const res = await fetch(
      `${BASE_URL}/api/scraped-pages/${source.slug}/?date=${getDateString(daysAgo)}&scraped_type=content`,
      {
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': API_KEY,
        },
      },
    )
    if (res.ok) {
      const data = await res.json()
      const articles = parseRssXml(data.content, source.name)
      return source.aiFeed ? articles : articles.filter(isAiArticle)
    }
    if (res.status >= 500) serverError = true
  }

  // No scrape in the last week is a normal empty result; a failing backend
  // is not.
  if (serverError) throw new Error(`News backend error for ${source.slug}`)
  return []
}

async function fetchNewsArticles(): Promise<NewsArticle[]> {
  const results = await Promise.allSettled(NEWS_SOURCES.map(fetchSource))

  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  const articles = results
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .filter((a) => new Date(a.pubDate) > sevenDaysAgo)
    .sort(
      (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime(),
    )

  // Throw instead of returning [], so a short outage isn't cached for an hour
  if (articles.length === 0 && results.some((r) => r.status === 'rejected')) {
    throw new Error('News fetch failed')
  }

  return articles
}

// One cached result for both /news and the homepage. Caching the result, not
// the single requests, matters: Next.js doesn't cache the 404s for days
// without a scrape, so the homepage (rebuilt every 5 min) would repeat up to
// 8 requests per source each time.
const getCachedNewsArticles = unstable_cache(
  fetchNewsArticles,
  ['news-articles-ai'],
  { revalidate: 3600 },
)

// Newest first, last 7 days. Returns [] on failure.
export async function getNewsArticles(): Promise<NewsArticle[]> {
  try {
    return await getCachedNewsArticles()
  } catch (error) {
    console.error('News fetch error:', error)
    return []
  }
}

// Newest headlines, with a maximum per source so one site can't fill the list.
// Only the fields the homepage shows, to keep the page small.
export function pickHeadlines(
  articles: NewsArticle[],
  count: number,
  maxPerSource: number,
): NewsHeadline[] {
  const perSource: Record<string, number> = {}
  const picked: NewsHeadline[] = []

  for (const { title, link, pubDate, source, sourceName } of articles) {
    if (picked.length === count) break
    const used = perSource[source] ?? 0
    if (used >= maxPerSource) continue
    perSource[source] = used + 1
    picked.push({ title, link, pubDate, source, sourceName })
  }

  return picked
}
