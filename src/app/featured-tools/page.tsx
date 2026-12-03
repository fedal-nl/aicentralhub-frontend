import { Metadata } from 'next'
import { getTools } from '@/lib/api'
import FeaturedToolsPageClient from '@/components/featured-tools/FeaturedToolsPageClient'

export const metadata: Metadata = {
  title: 'Featured AI Tools',
  description:
    'Hand-picked featured AI tools selected by the AI CentralHub team.',
  alternates: { canonical: '/featured-tools' },
}

// Tools used to be fetched client-side after hydration, so the initial HTML
// had no tools in it. Fetching here puts them in the HTML (crawlers, faster
// first paint) and lets the page be served from the ISR cache. 1h matches
// getTools' own revalidate window.
export const revalidate = 3600

export default async function FeaturedToolsPage() {
  const tools = await getTools({ featured: true, page_size: 12 })
    .then((d) => d.results)
    .catch(() => null)

  return <FeaturedToolsPageClient tools={tools} />
}
