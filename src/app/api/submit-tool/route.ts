import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { authenticatedFetch } from '@/lib/backendAuth'
import { auth } from '@/auth'
import {
  toPlainShortDescription,
  validateDescriptions,
} from '@/lib/descriptionRules'

// Escapes user input before it goes into the notification emails' HTML, so a
// submission can't inject links or markup into the admin inbox or the
// submitter's confirmation email.
function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

// Keeps line breaks of multi-line fields (e.g. the full description) in the
// email after escaping.
const escapeMultiline = (value: unknown) =>
  escapeHtml(value).replace(/\r?\n/g, '<br/>')

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      url,
      category,
      subcategory,
      shortDescription,
      longDescription,
      pricing,
      appType,
      logoUrl,
      metaDescription,
    } = body

    // Submitter identity comes from the session, never from the request
    // body: otherwise anyone signed in could have the confirmation email sent
    // to any address.
    const session = await auth()
    const submitterEmail = session?.user?.email
    const submitterName = session?.user?.name ?? 'there'
    if (!submitterEmail) {
      return NextResponse.json(
        { error: 'Please sign in to submit a tool.' },
        { status: 401 },
      )
    }

    if (
      !name ||
      !url ||
      !category ||
      !subcategory ||
      !shortDescription ||
      !longDescription ||
      !pricing ||
      !appType ||
      !metaDescription
    ) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 },
      )
    }

    // Same description rules as the form, enforced here too so they can't be
    // skipped by calling this route directly.
    const descriptionError = validateDescriptions(
      String(shortDescription),
      String(longDescription),
    )
    if (descriptionError) {
      return NextResponse.json({ error: descriptionError }, { status: 400 })
    }
    const cleanShortDescription = toPlainShortDescription(
      String(shortDescription),
    )
    const cleanLongDescription = String(longDescription).trim()

    // Validate URL is reachable and not a known spam domain
    const BLOCKED_DOMAINS = [
      'bit.ly',
      'tinyurl.com',
      'shorturl.at',
      't.co',
      'goo.gl',
      'ow.ly',
      'buff.ly',
      'adf.ly',
      'shorte.st',
    ]

    // Check for URL shorteners / redirect services
    const urlObj = new URL(url)
    if (BLOCKED_DOMAINS.includes(urlObj.hostname)) {
      return NextResponse.json(
        {
          error:
            'URL shorteners are not allowed. Please provide the direct URL to your tool.',
        },
        { status: 400 },
      )
    }

    // Check if URL is reachable
    try {
      const urlCheck = await fetch(url, {
        method: 'HEAD',
        signal: AbortSignal.timeout(5000),
        redirect: 'manual', // don't follow redirects
      })
      // 200 = ok, 3xx = redirect (also acceptable for real sites)
      if (!urlCheck.ok && urlCheck.status >= 400) {
        return NextResponse.json(
          {
            error:
              'The tool URL appears to be unreachable. Please check the URL and try again.',
          },
          { status: 400 },
        )
      }
    } catch {
      return NextResponse.json(
        {
          error:
            'The tool URL could not be reached. Please check the URL and try again.',
        },
        { status: 400 },
      )
    }

    const resendApiKey = process.env.RESEND_API_KEY
    if (!resendApiKey) {
      console.error('Submit tool error: RESEND_API_KEY is not configured')
      return NextResponse.json(
        { error: 'Email service is unavailable' },
        { status: 503 },
      )
    }
    const resend = new Resend(resendApiKey)

    // Submit to backend — creates tool with is_active=false pending review
    const res = await authenticatedFetch('/api/tools/', {
      method: 'POST',
      body: JSON.stringify({
        name,
        website_url: url,
        description: cleanShortDescription,
        long_description: cleanLongDescription,
        category,
        subcategory,
        pricing_model: pricing,
        app_type: appType,
        logo_url: logoUrl ?? '',
        meta_description: metaDescription,
      }),
    })

    if (!res.ok) {
      const error = await res.json()
      console.error('Backend tool submission error:', error)

      let errorMessage =
        'Failed to submit tool. Please check your details and try again.'

      // Backend validation errors that are already user-facing — check
      // this first since it's the most specific message.
      if (error.non_field_errors?.[0]) {
        errorMessage = error.non_field_errors[0]
      } else if (error.website_url) {
        errorMessage = 'A tool with this URL already exists in our directory.'
      } else if (error.name) {
        errorMessage = 'A tool with this name already exists in our directory.'
      } else if (error.category) {
        errorMessage =
          'Invalid category selected. Please choose a valid category.'
      } else if (error.subcategory) {
        errorMessage =
          'Invalid subcategory selected. Please choose a valid subcategory.'
      } else if (error.detail) {
        errorMessage = error.detail
      }

      return NextResponse.json({ error: errorMessage }, { status: res.status })
    }

    const tool = await res.json()

    // Notify admin
    await resend.emails.send({
      from: 'AI CentralHub <noreply@info.ai-centralhub.com>',
      to: process.env.CONTACT_EMAIL!,
      subject: `New Tool Submission: ${String(name).slice(0, 100)}`,
      html: `
        <h2>New Tool Submission</h2>
        <p><strong>Submitted by:</strong> ${escapeHtml(submitterName)} (${escapeHtml(submitterEmail)})</p>
        <p><strong>Tool ID in Django:</strong> ${escapeHtml(tool.id)}</p>
        <hr/>
        <p><strong>Tool Name:</strong> ${escapeHtml(name)}</p>
        <p><strong>URL:</strong> ${escapeHtml(url)} (do not click — verify in Django admin first)</p>
        <p><strong>Category:</strong> ${escapeHtml(category)} → ${escapeHtml(subcategory)}</p>
        <p><strong>Pricing:</strong> ${escapeHtml(pricing)}</p>
        <p><strong>App Type:</strong> ${escapeHtml(appType)}</p>
        ${logoUrl ? `<p><strong>Logo URL:</strong> ${escapeHtml(logoUrl)}</p>` : ''}
        <hr/>
        <p><strong>Short Description:</strong><br/>${escapeHtml(cleanShortDescription)}</p>
        <p><strong>Full Description:</strong><br/>${escapeMultiline(cleanLongDescription)}</p>
        <p><strong>Meta Description:</strong><br/>${escapeHtml(metaDescription)}</p>
        <hr/>
        <p><em>Review in Django admin: open the tool submission, set the status (approved, on hold or rejected) and add a comment for the submitter. Approving publishes the tool automatically.</em></p>
        ${
          process.env.DJANGO_ADMIN_URL
            ? `<p><a href="${process.env.DJANGO_ADMIN_URL}api/toolsubmission/?q=${encodeURIComponent(String(name))}">Open submission in Django Admin</a></p>
        <p><a href="${process.env.DJANGO_ADMIN_URL}api/aitool/${encodeURIComponent(String(tool.id))}/change/">Open tool in Django Admin</a></p>`
            : ''
        }
      `,
    })

    // Confirm to submitter
    await resend.emails.send({
      from: 'AI CentralHub <noreply@info.ai-centralhub.com>',
      to: submitterEmail,
      subject: `We received your submission: ${String(name).slice(0, 100)}`,
      html: `
        <h2>Thanks for submitting ${escapeHtml(name)}!</h2>
        <p>Hi ${escapeHtml(submitterName)},</p>
        <p>We've received your tool submission and our team will review it within 3-5 business days.</p>
        <p><strong>What happens next:</strong></p>
        <ul>
          <li>Our team reviews your submission for quality and accuracy</li>
          <li>If approved, your tool will appear in the AI CentralHub directory</li>
          <li>Any feedback from our team will be shown alongside your submission</li>
        </ul>
        <p>You can follow the status of your submission at any time on the <strong>My Submissions</strong> tab of your <a href="https://ai-centralhub.com/dashboard">dashboard</a>.</p>
        <p>In the meantime, <a href="https://ai-centralhub.com">browse our directory</a> to discover more AI tools.</p>
        <br/>
        <p>The AI CentralHub Team</p>
      `,
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Submit tool error:', error)
    return NextResponse.json({ error: 'Failed to submit' }, { status: 500 })
  }
}
