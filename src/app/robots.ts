import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/dashboard',
          '/api/',
          '/submit-tool/success',
          // "Report this listing" prefills the contact form with
          // ?reason=…&tool=<slug>, a separate URL per tool. Crawlers fetched
          // thousands of them; the plain /contact page stays crawlable.
          '/contact?',
          '/*?*search=',
          '/*?*sort=',
          '/*?*ordering=',
          '/*?*page=',
          '/wp-admin/',
          '/wp-login.php',
        ],
      },
    ],
    sitemap: 'https://ai-centralhub.com/sitemap.xml',
  }
}
