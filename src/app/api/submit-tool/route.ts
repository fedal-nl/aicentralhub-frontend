import { NextRequest, NextResponse } from 'next/server'
import { Resend } from 'resend'
import { authenticatedFetch } from '@/lib/backendAuth'
import { auth } from '@/auth'
import { checkToolUrl } from '@/lib/urlCheck'
import {
  hasReachedDailyLimit,
  isBlockedSubmitter,
  MAX_SUBMISSIONS_PER_DAY,
} from '@/lib/submissionLimit'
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

// DRF returns field errors as a list of strings ("name": ["…"]) and some
// errors as a plain string ("detail": "…"). Return the first message either way.
function firstMessage(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim()) return value
  if (Array.isArray(value) && typeof value[0] === 'string') return value[0]
  return undefined
}

// Same rules as Django's slugify(), which the backend uses to build a tool's
// slug from its name. Used to check whether a name is already taken.
function djangoSlugify(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[^\p{ASCII}]/gu, '')
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/[-\s]+/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
}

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

    if (isBlockedSubmitter(submitterEmail)) {
      return NextResponse.json(
        {
          error:
            'This account can no longer submit tools. Contact us if you think this is a mistake.',
        },
        { status: 403 },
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
      !appType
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

    // Block clearly bad URLs; let uncertain ones through and flag them in
    // the admin email (see lib/urlCheck.ts).
    const urlCheck = await checkToolUrl(String(url))
    if (urlCheck.outcome === 'blocked') {
      return NextResponse.json({ error: urlCheck.reason }, { status: 400 })
    }
    if (urlCheck.outcome === 'unverified') {
      console.warn(`Submit tool: URL not verified (${urlCheck.detail}): ${url}`)
    }
    const urlCheckLine =
      urlCheck.outcome === 'ok'
        ? `OK (${urlCheck.detail})`
        : `NOT VERIFIED (${urlCheck.detail}) — check the site manually before approving`

    const resendApiKey = process.env.RESEND_API_KEY
    if (!resendApiKey) {
      console.error('Submit tool error: RESEND_API_KEY is not configured')
      return NextResponse.json(
        { error: 'Email service is unavailable' },
        { status: 503 },
      )
    }
    const resend = new Resend(resendApiKey)

    // Checked right before saving, so several quick submissions in a row are
    // counted as accurately as possible.
    if (await hasReachedDailyLimit()) {
      return NextResponse.json(
        {
          error: `You can submit up to ${MAX_SUBMISSIONS_PER_DAY} tools per 24 hours. Please try again later.`,
        },
        { status: 429 },
      )
    }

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
      }),
    })

    if (!res.ok) {
      // The backend doesn't always answer with JSON: an unhandled error
      // (for example a database error) or a blocked request returns an HTML
      // page. Read the body as text first so that never turns into a generic
      // "Failed to submit".
      const body = await res.text()
      let error: Record<string, unknown> = {}
      try {
        error = JSON.parse(body)
      } catch {
        console.error(
          `Backend tool submission error: status ${res.status}, non-JSON response:`,
          body.slice(0, 300),
        )

        // The backend currently answers a duplicate name with a database
        // error page instead of a validation error (the slug, made from the
        // name, must be unique). Check whether a listed tool already uses
        // this slug, so the submitter knows what to change.
        const slug = djangoSlugify(String(name)).slice(0, 280)
        let nameTaken = false
        if (slug) {
          try {
            const check = await authenticatedFetch(
              `/api/tools/${encodeURIComponent(slug)}/`,
            )
            nameTaken = check.ok
          } catch {
            // ignore: fall through to the general message
          }
        }

        if (nameTaken) {
          return NextResponse.json(
            {
              error:
                'A tool with this name already exists in our directory. Check whether your tool is already listed, or use a more specific name.',
            },
            { status: 409 },
          )
        }

        // Tools awaiting review aren't visible through the API, so a name
        // used by a pending submission can't be checked here.
        return NextResponse.json(
          {
            error:
              "We couldn't save your tool. This usually means a tool with the same name has already been submitted and is awaiting review. Try a more specific name, or contact us if the problem continues.",
          },
          { status: 502 },
        )
      }
      console.error('Backend tool submission error:', error)

      let errorMessage =
        'Failed to submit tool. Please check your details and try again.'

      // Backend validation errors that are already user-facing — check
      // this first since it's the most specific message.
      if (firstMessage(error.non_field_errors)) {
        errorMessage = firstMessage(error.non_field_errors)!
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
      } else if (firstMessage(error.description)) {
        errorMessage = firstMessage(error.description)!
      } else if (firstMessage(error.long_description)) {
        errorMessage = firstMessage(error.long_description)!
      } else if (firstMessage(error.detail)) {
        errorMessage = firstMessage(error.detail)!
      }

      return NextResponse.json({ error: errorMessage }, { status: res.status })
    }

    const tool = await res.json()

    // The tool is saved at this point, so a failed email must not turn into
    // a failed submission: the submitter would try again and hit the
    // duplicate URL error. Log it and carry on.
    try {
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
          <p><strong>URL check:</strong> ${escapeHtml(urlCheckLine)}</p>
          <p><strong>Category:</strong> ${escapeHtml(category)} → ${escapeHtml(subcategory)}</p>
          <p><strong>Pricing:</strong> ${escapeHtml(pricing)}</p>
          <p><strong>App Type:</strong> ${escapeHtml(appType)}</p>
          ${logoUrl ? `<p><strong>Logo URL:</strong> ${escapeHtml(logoUrl)}</p>` : ''}
          <hr/>
          <p><strong>Short Description:</strong><br/>${escapeHtml(cleanShortDescription)}</p>
          <p><strong>Full Description:</strong><br/>${escapeMultiline(cleanLongDescription)}</p>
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
    } catch (emailError) {
      console.error('Submit tool: tool saved but email failed:', emailError)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Submit tool error:', error)
    return NextResponse.json(
      {
        error:
          'Something went wrong while submitting your tool. Please try again later or contact us.',
      },
      { status: 500 },
    )
  }
}
