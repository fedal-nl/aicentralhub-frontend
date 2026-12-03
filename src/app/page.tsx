import { getTotalToolCount, formatToolCount } from '@/lib/toolCount'
import { getTools, getCategories } from '@/lib/api'
import HeroSection from '@/components/home/HeroSection'
import StatsBanner from '@/components/home/StatsBanner'
import FeaturedTools from '@/components/home/FeaturedTools'
import WhySection from '@/components/home/WhySection'
import CategoriesGrid from '@/components/home/CategoriesGrid'
import RecentTools from '@/components/home/RecentTools'
import WebsiteStructuredData from '@/components/structured-data/WebsiteStructuredData'
import NewsletterSection from '@/components/home/NewsletterSection'

// Featured, recent and category data used to be fetched client-side after
// hydration (three extra round trips through the API proxy, skeletons, then
// a full re-render). Fetching here puts the content in the initial HTML and
// lets the page be served from the ISR cache. 1h matches getTools /
// getCategories' own revalidate window.
export const revalidate = 3600

export default async function HomePage() {
  const [count, featured, recent, categories] = await Promise.all([
    getTotalToolCount(),
    getTools({ featured: true, page_size: 12 })
      .then((d) => d.results)
      .catch(() => null),
    getTools({ page_size: 8, sort: '-approval_date' })
      .then((d) => d.results)
      .catch(() => null),
    getCategories().catch(() => null),
  ])
  const toolCountLabel = formatToolCount(count)

  return (
    <>
      <WebsiteStructuredData toolCountLabel={toolCountLabel} />
      <HeroSection toolCountLabel={toolCountLabel} />
      <StatsBanner toolCountLabel={toolCountLabel} />
      <WhySection toolCountLabel={toolCountLabel} />
      <FeaturedTools tools={featured} />
      <CategoriesGrid categories={categories} />
      <NewsletterSection />
      <RecentTools tools={recent} />
    </>
  )
}
