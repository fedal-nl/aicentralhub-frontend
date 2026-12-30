'use client'

import { useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import AuthPageLayout from './AuthPageLayout'
import AuthButtons from './AuthButtons'
import { safeCallbackUrl } from '@/lib/loginRedirect'

export default function SignupPageClient() {
  const { status } = useSession()
  const router = useRouter()

  useEffect(() => {
    // Already logged in: go where the visitor was headed (?callbackUrl=),
    // or to the dashboard when they opened this page directly.
    if (status === 'authenticated') {
      const callbackUrl = new URLSearchParams(window.location.search).get(
        'callbackUrl',
      )
      router.replace(safeCallbackUrl(callbackUrl, '/dashboard'))
    }
  }, [status, router])

  // Only hide the form once we know the user is logged in (redirecting).
  // While the session is still loading — which is always the case on the
  // server render — show the form, so the page isn't blank on first paint
  // and the footer isn't pushed down when it appears (CLS/LCP).
  if (status === 'authenticated') {
    return null
  }

  return (
    <AuthPageLayout
      title="Create your account"
      subtitle="Join AI CentralHub — free forever"
      footerText="Already have an account?"
      footerLinkText="Log in"
      footerLinkHref="/login">
      <AuthButtons />
    </AuthPageLayout>
  )
}
