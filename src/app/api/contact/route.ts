import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify'

const isValidEmail = (email: string) =>
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/.test(
    email.trim(),
  )

// Form values go into the HTML email, so escape them first.
const escapeHtml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

// Checks the Turnstile token with Cloudflare. Returns true only when
// Cloudflare confirms the token is valid for this request.
async function verifyTurnstile(
  token: string,
  secret: string,
  remoteIp: string | null,
): Promise<boolean> {
  const formData = new FormData()
  formData.append('secret', secret)
  formData.append('response', token)
  if (remoteIp) formData.append('remoteip', remoteIp)

  try {
    const res = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      body: formData,
    })
    if (!res.ok) return false
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch (error) {
    console.error('Contact form error: Turnstile verification failed', error)
    return false
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      email,
      company,
      reason,
      message,
      website,
      turnstileToken,
    } = body

    // Honeypot: the "website" field is hidden from people, so only bots
    // fill it in. Pretend it worked and send nothing.
    if (typeof website === 'string' && website.trim() !== '') {
      return NextResponse.json({ success: true })
    }

    if (!name || !email || !reason || !message) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 },
      )
    }

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 },
      )
    }

    const turnstileSecret = process.env.TURNSTILE_SECRET_KEY
    if (!turnstileSecret) {
      console.error('Contact form error: TURNSTILE_SECRET_KEY is not configured')
      return NextResponse.json(
        { error: 'Contact service is unavailable' },
        { status: 503 },
      )
    }

    if (!turnstileToken || typeof turnstileToken !== 'string') {
      return NextResponse.json(
        { error: 'Please complete the security check' },
        { status: 400 },
      )
    }

    // Behind Cloudflare, the visitor's IP is in cf-connecting-ip.
    const remoteIp =
      request.headers.get('cf-connecting-ip') ??
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
      null

    const isHuman = await verifyTurnstile(
      turnstileToken,
      turnstileSecret,
      remoteIp,
    )
    if (!isHuman) {
      return NextResponse.json(
        { error: 'Security check failed. Please try again.' },
        { status: 400 },
      )
    }

    const resendApiKey = process.env.RESEND_API_KEY
    if (!resendApiKey) {
      console.error('Contact form error: RESEND_API_KEY is not configured')
      return NextResponse.json(
        { error: 'Contact service is unavailable' },
        { status: 503 },
      )
    }

    const resend = new Resend(resendApiKey)

    const safeName = escapeHtml(String(name))
    const safeEmail = escapeHtml(String(email))
    const safeCompany = company ? escapeHtml(String(company)) : ''
    const safeReason = escapeHtml(String(reason))
    const safeMessage = escapeHtml(String(message)).replace(/\n/g, '<br>')

    await resend.emails.send({
      from: 'AI CentralHub Contact Form <noreply@info.ai-centralhub.com>',
      to: process.env.CONTACT_EMAIL!,
      replyTo: email,
      subject: `[${reason}] New message from ${name}`,
      html: `
    <h2>New Contact Form Submission</h2>
    <p><strong>Name:</strong> ${safeName}</p>
    <p><strong>Email:</strong> ${safeEmail}</p>
    ${safeCompany ? `<p><strong>Company:</strong> ${safeCompany}</p>` : ''}
    <p><strong>Reason:</strong> ${safeReason}</p>
    <p><strong>Message:</strong></p>
    <p>${safeMessage}</p>
  `,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Contact form error:', error)
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 },
    )
  }
}
