import { Metadata } from 'next'
import NewsPageClient from '@/components/news/NewsPageClient'
import { getNewsArticles } from '@/lib/news'

export const metadata: Metadata = {
  title: 'AI News',
  description:
    'Stay up to date with the latest AI news from TechCrunch, The Verge, MIT Technology Review, The Decoder, Ars Technica AI and more.',
  alternates: { canonical: '/news' },
}

export const revalidate = 3600

export default async function NewsPage() {
  const articles = await getNewsArticles()

  return <NewsPageClient articles={articles} />
}
