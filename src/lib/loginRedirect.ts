// Where to send someone after they log in.
//
// The login page reads ?callbackUrl= so a visitor who clicks "Write a review"
// or the favorite heart on a tool page comes back to that page, not the
// homepage. Only same-site paths are accepted ("/tool/x?tab=1"), never a full
// URL or a protocol-relative "//other-site.com", so the parameter can't be
// used to send people to another site after login.

export function safeCallbackUrl(
  value: string | null | undefined,
  fallback = '/',
): string {
  if (!value) return fallback
  if (!value.startsWith('/')) return fallback
  if (value.startsWith('//') || value.startsWith('/\\')) return fallback
  return value
}

// Login URL that returns the visitor to the page they're on now.
// Browser-only: call it from click handlers, not during render.
export function loginUrlForCurrentPage(): string {
  const { pathname, search } = window.location
  if (pathname === '/login' || pathname === '/signup') return '/login'
  return `/login?callbackUrl=${encodeURIComponent(pathname + search)}`
}
