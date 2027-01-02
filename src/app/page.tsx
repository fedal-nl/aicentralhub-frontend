import { getTotalToolCount, formatToolCount } from '@/lib/toolCount'
import { getTools, getCategories } from '@/lib/api'
import { getNewsArticles, pickHeadlines } from '@/lib/news'
import HeroSection from '@/components/home/HeroSection'
import FeaturedTools from '@/components/home/FeaturedTools'
import WhySection from '@/components/home/WhySection'
import CategoriesGrid from '@/components/home/CategoriesGrid'
import RecentTools from '@/components/home/RecentTools'
import WebsiteStructuredData from '@/components/structured-data/WebsiteStructuredData'
import NewsletterSection from '@/components/home/NewsletterSection'

// Featured, recent and category data used to be fetched client-side after
// hydration (three extra round trips through the API proxy, skeletons, then
// a full re-render). Fetching here puts the content in the initial HTML and
// lets the page be served from the ISR cache.
//
// 5 min (was 1h) so newly approved tools show up in "Recently Added"
// quickly: with 1h here plus getTools' own 1h data cache, a new approval
// could take ~2h to appear. Featured tools and categories keep their 1h
// data cache, so a rebuild only re-fetches the 8 recent tools.
// TODO: once the backend's approval webhook (/api/notify-submission) exists,
// call revalidatePath('/') there and raise this back to 3600.
export const revalidate = 300

const RECENT_TOOLS_REVALIDATE = 300

const NEWS_COUNT = 10
const NEWS_MAX_PER_SOURCE = 3

export default async function HomePage() {
  const [count, featured, recent, categories, news] = await Promise.all([
    getTotalToolCount(),
    getTools({ featured: true, page_size: 12 })
      .then((d) => d.results)
      .catch(() => null),
    getTools(
      { page_size: 8, sort: '-approval_date' },
      { revalidate: RECENT_TOOLS_REVALIDATE },
    )
      .then((d) => d.results)
      .catch(() => null),
    getCategories().catch(() => null),
    getNewsArticles(),
  ])
  const toolCountLabel = formatToolCount(count)

  return (
    <>
      <WebsiteStructuredData toolCountLabel={toolCountLabel} />
      <HeroSection toolCountLabel={toolCountLabel} />
      <FeaturedTools tools={featured} />
      <CategoriesGrid categories={categories} />
      <RecentTools
        tools={recent}
        news={pickHeadlines(news, NEWS_COUNT, NEWS_MAX_PER_SOURCE)}
      />
      <WhySection toolCountLabel={toolCountLabel} />
      <NewsletterSection />
    </>
  )
}
