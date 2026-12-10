// Checks a submitted tool URL before the submission is accepted.
//
// Only clear failures block a submission: a malformed or non-public URL, a
// URL shortener, a domain that doesn't exist, or a page that returns 404/410.
// Everything else that can't be confirmed (timeouts, bot protection returning
// 403, HEAD not allowed, slow sites such as gemini.google.com) is let through
// and flagged in the admin email, because every submission is reviewed by
// hand anyway and a false "unreachable" turns away real tools.

export type UrlCheckResult =
  | { outcome: 'ok'; detail: string }
  | { outcome: 'blocked'; reason: string }
  | { outcome: 'unverified'; detail: string }

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  'shorturl.at',
  't.co',
  'goo.gl',
  'ow.ly',
  'buff.ly',
  'adf.ly',
  'shorte.st',
])

const TIMEOUT_MS = 8000

// Hostnames that point at our own server or a private network. The server
// should never be made to fetch those on a submitter's behalf.
function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '')

  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true
  }

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4) {
    const [a, b] = [Number(ipv4[1]), Number(ipv4[2])]
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 100 && b >= 64 && b <= 127)
    )
  }

  if (host.includes(':')) {
    // IPv6 literal: loopback, unspecified, unique-local, link-local.
    return (
      host === '::1' ||
      host === '::' ||
      /^f[cd][0-9a-f]{2}:/.test(host) ||
      /^fe[89ab][0-9a-f]:/.test(host)
    )
  }

  return false
}

async function request(url: string, method: 'HEAD' | 'GET') {
  const res = await fetch(url, {
    method,
    redirect: 'manual', // a redirect (e.g. to a login page) still proves the site is up
    signal: AbortSignal.timeout(TIMEOUT_MS),
    headers: {
      'User-Agent':
        'Mozilla/5.0 (compatible; AICentralHubBot/1.0; +https://ai-centralhub.com)',
      Accept: 'text/html,application/xhtml+xml,*/*;q=0.8',
    },
  })
  // We only need the status; don't download the page.
  await res.body?.cancel().catch(() => undefined)
  return res.status
}

function errorCode(err: unknown): string {
  const e = err as { name?: string; code?: string; cause?: { code?: string } }
  return e?.cause?.code ?? e?.code ?? e?.name ?? 'unknown error'
}

export async function checkToolUrl(rawUrl: string): Promise<UrlCheckResult> {
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    return { outcome: 'blocked', reason: 'Please enter a valid URL.' }
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return {
      outcome: 'blocked',
      reason: 'The URL must start with https:// or http://.',
    }
  }

  if (isPrivateHost(url.hostname)) {
    return {
      outcome: 'blocked',
      reason: 'Please enter the public website address of your tool.',
    }
  }

  if (SHORTENER_DOMAINS.has(url.hostname.toLowerCase())) {
    return {
      outcome: 'blocked',
      reason:
        'URL shorteners are not allowed. Please provide the direct URL to your tool.',
    }
  }

  let status: number | null = null
  let lastError: unknown = null

  // HEAD first (cheapest). Many sites reject or mishandle HEAD, so fall back
  // to GET when HEAD fails or is refused.
  for (const method of ['HEAD', 'GET'] as const) {
    try {
      status = await request(url.toString(), method)
      lastError = null
      if (![403, 405, 501].includes(status)) break
    } catch (err) {
      lastError = err
      if (errorCode(err) === 'ENOTFOUND') break // no point retrying
    }
  }

  if (status !== null && status < 400) {
    return { outcome: 'ok', detail: `responded with ${status}` }
  }

  if (status === 404 || status === 410) {
    return {
      outcome: 'blocked',
      reason: `The tool URL returned "page not found" (${status}). Please check the URL and try again.`,
    }
  }

  if (status !== null) {
    return { outcome: 'unverified', detail: `responded with ${status}` }
  }

  const code = errorCode(lastError)
  if (code === 'ENOTFOUND') {
    return {
      outcome: 'blocked',
      reason:
        "The tool's domain doesn't seem to exist. Please check the URL and try again.",
    }
  }

  return { outcome: 'unverified', detail: `could not connect (${code})` }
}
