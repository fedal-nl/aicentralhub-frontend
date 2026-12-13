import { NextResponse } from 'next/server'
import { auth } from '@/auth'

// /submit-tool is public on purpose: logged-out visitors see a landing page
// with the listing rules (see app/submit-tool/page.tsx). The submit API route
// rejects requests without a session, so only the dashboard needs a redirect.
export default auth((req) => {
  const isLoggedIn = !!req.auth
  const protectedPaths = ['/dashboard']
  const isProtected = protectedPaths.some((path) =>
    req.nextUrl.pathname.startsWith(path),
  )

  if (isProtected && !isLoggedIn) {
    const loginUrl = new URL('/login', req.nextUrl.origin)
    loginUrl.searchParams.set('callbackUrl', req.nextUrl.pathname)
    return NextResponse.redirect(loginUrl)
  }
})

export const config = {
  matcher: ['/dashboard'],
}
