export interface NewsArticle {
  title: string
  link: string
  description: string
  pubDate: string
  author: string
  categories: string[]
  source: string
  sourceName: string
}

// The fields the homepage news column needs
export type NewsHeadline = Pick<
  NewsArticle,
  'title' | 'link' | 'pubDate' | 'source' | 'sourceName'
>

export interface NewsSource {
  slug: string
  name: string
  url: string
}
