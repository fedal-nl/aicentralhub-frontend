import Script from 'next/script'

// Cloudflare Web Analytics: cookieless visitor counts. It sets no cookies and
// stores nothing in the browser, so it doesn't depend on the cookie banner,
// and most bots aren't counted because they don't run JavaScript.
//
// The site token is not a secret: it only accepts beacons from our domain.
// In Cloudflare, automatic injection must be off for this site, otherwise
// every page view is counted twice.
const CF_BEACON_TOKEN = process.env.NEXT_PUBLIC_CF_BEACON_TOKEN

export default function CloudflareWebAnalytics() {
  if (!CF_BEACON_TOKEN) return null

  return (
    <Script
      type="module"
      src="https://static.cloudflareinsights.com/beacon.min.js"
      data-cf-beacon={JSON.stringify({ token: CF_BEACON_TOKEN })}
      strategy="afterInteractive"
    />
  )
}
