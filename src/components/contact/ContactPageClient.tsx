'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Turnstile, type TurnstileInstance } from '@marsidev/react-turnstile'
import {
  Box,
  Container,
  Typography,
  Grid,
  TextField,
  Button,
  Stack,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Chip,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  FormHelperText,
  Alert,
  AlertTitle,
} from '@mui/material'
import Link from 'next/link'
import { Theme } from '@mui/material/styles'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import SendIcon from '@mui/icons-material/Send'
import EmailIcon from '@mui/icons-material/Email'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

interface ContactPageClientProps {
  toolCountLabel: string
}

// New tools go through /submit-tool. This reason exists so people looking
// for a "submit" option find it here and get sent there; the form can't be
// sent with it.
const NEW_TOOL_REASON = 'Submit a new tool'

// Tool pages link here with ?reason=report-listing&tool=<slug> so the
// report arrives with the reason and the listing already filled in.
const REPORT_LISTING_REASON = 'Report a Listing or Review'
const REPORT_LISTING_PARAM = 'report-listing'
const SLUG_PATTERN = /^[a-z0-9-]+$/
const SITE_URL = 'https://ai-centralhub.com'

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ''

const contactReasons = [
  NEW_TOOL_REASON,
  'General Inquiry',
  'Feedback',
  'Existing Tool Update Request',
  REPORT_LISTING_REASON,
  'Report an Issue',
  'Partnership / Collaboration',
  'Press & Media',
  'Other',
]

const isValidEmail = (email: string) =>
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/.test(
    email.trim(),
  )

// Reads the query string in its own Suspense boundary, so the rest of the
// contact page (form and FAQ) stays statically rendered.
function ReportListingPrefill({
  onPrefill,
}: {
  onPrefill: (toolSlug: string | null) => void
}) {
  const searchParams = useSearchParams()
  const reason = searchParams.get('reason')
  const tool = searchParams.get('tool')

  useEffect(() => {
    if (reason !== REPORT_LISTING_PARAM) return
    onPrefill(tool && SLUG_PATTERN.test(tool) ? tool : null)
  }, [reason, tool, onPrefill])

  return null
}

const RequiredMark = () => (
  <Box
    component="span"
    sx={{
      color: (theme) => theme.customColors.lightError,
      ml: 0.3,
      fontWeight: 700,
    }}>
    *
  </Box>
)

export default function ContactPageClient({
  toolCountLabel,
}: ContactPageClientProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [company, setCompany] = useState('')
  const [reason, setReason] = useState('')
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  // Honeypot: hidden from people, so only bots fill it in.
  const [website, setWebsite] = useState('')
  const [turnstileToken, setTurnstileToken] = useState('')
  const turnstileRef = useRef<TurnstileInstance | null>(null)

  const handleReportPrefill = useCallback((toolSlug: string | null) => {
    setReason(REPORT_LISTING_REASON)
    if (toolSlug) {
      setMessage(
        (current) =>
          current ||
          `Listing: ${SITE_URL}/tool/${toolSlug}\n\nWhat is wrong with this listing:\n`,
      )
    }
  }, [])

  const isNewToolReason = reason === NEW_TOOL_REASON
  const isFormValid =
    name &&
    isValidEmail(email) &&
    reason &&
    !isNewToolReason &&
    message &&
    turnstileToken

  const faqs = [
    {
      question: 'How do I submit my AI tool to the directory?',
      answer:
        'You can submit your AI tool directly via our Submit a Tool page at ai-centralhub.com/submit-tool. Simply fill in the details about your tool and our team will review it within 3-5 business days.',
    },
    {
      question: 'Can I submit more than one tool?',
      answer:
        'Yes. Each tool you submit is reviewed by our team for quality and relevance before it is added to the directory, and you will get feedback on every submission.',
    },
    {
      question: 'Is AI CentralHub free to use?',
      answer: `Yes, AI CentralHub is completely free to browse and use. You can search, filter and explore all ${toolCountLabel} tools without any cost or sign-up required.`,
    },
    {
      question: 'How do you select which tools get listed?',
      answer:
        'Our team reviews each submission for quality, functionality and relevance before adding it to the directory. We look for tools that are actively maintained, provide real value, and have a clear use case within their category.',
    },
    {
      question: 'Can I advertise on AI CentralHub?',
      answer:
        "We offer featured placements and sponsored listings for AI tools. Please reach out via the contact form with your requirements and we'll send you our media kit.",
    },
    {
      question: 'How often is the directory updated?',
      answer:
        'We update our directory regularly with new tools and updated information. Our team reviews submissions and monitors the AI landscape to keep listings accurate.',
    },
    {
      question: "How do I update information for a tool that's already listed?",
      answer:
        "If a tool you own or manage is already listed and needs updated details (pricing, description, features, etc.), use the contact form and select 'Existing Tool Update Request' as your reason. Include the tool name and what needs to change, and our team will review and update it.",
    },
  ]

  const handleSubmit = async () => {
    if (!isFormValid) return

    setSending(true)
    setError('')

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          company,
          reason,
          message,
          website,
          turnstileToken,
        }),
      })

      if (!res.ok) throw new Error('Failed to send')
      setSubmitted(true)
    } catch {
      setError('Something went wrong. Please try again or email us directly.')
      // A Turnstile token can only be used once, so get a fresh one.
      setTurnstileToken('')
      turnstileRef.current?.reset()
    } finally {
      setSending(false)
    }
  }

  const textFieldSx = {
    '& .MuiOutlinedInput-root': {
      color: (theme: Theme) => theme.customColors.lightText,
      borderRadius: '10px',
      background: (theme: Theme) => theme.customColors.lightBg,
      '& fieldset': {
        borderColor: (theme: Theme) => theme.customColors.lightBorder,
      },
      '&:hover fieldset': {
        borderColor: (theme: Theme) => theme.customColors.lightTextSecondary,
      },
      '&.Mui-focused fieldset': { borderColor: 'primary.main' },
    },
    '& .MuiInputLabel-root': {
      color: (theme: Theme) => theme.customColors.lightTextSecondary,
    },
  }

  return (
    <Box
      sx={{
        background: (theme) => theme.customColors.lightBgAlt,
        minHeight: '100vh',
      }}>
      <Suspense fallback={null}>
        <ReportListingPrefill onPrefill={handleReportPrefill} />
      </Suspense>
      {/* Header */}
      <Box
        sx={{
          background: (theme) => theme.customColors.lightBg,
          borderBottom: (theme) =>
            `1px solid ${theme.customColors.lightBorderSubtle}`,
          py: 8,
        }}>
        <Container maxWidth="xl">
          <Typography
            variant="overline"
            sx={{
              color: (theme) => theme.customColors.lightAccent,
              fontWeight: 700,
              letterSpacing: '0.15em',
            }}>
            Get in touch
          </Typography>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              color: (theme) => theme.customColors.lightText,
              mt: 0.5,
            }}>
            Contact Us
          </Typography>
          <Typography
            variant="body1"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              mt: 1,
              maxWidth: 560,
              lineHeight: 1.8,
            }}>
            Have a question, feedback or a partnership idea? We&apos;d love to
            hear from you. Want to list your AI tool? Use our{' '}
            <Box
              component={Link}
              href="/submit-tool"
              sx={{
                color: (theme) => theme.customColors.lightAccent,
                fontWeight: 600,
                textDecoration: 'underline',
              }}>
              Submit a Tool
            </Box>{' '}
            page.
          </Typography>
          <Typography
            variant="caption"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              mt: 1.5,
              display: 'block',
            }}>
            Fields marked with{' '}
            <Box
              component="span"
              sx={{
                color: (theme) => theme.customColors.lightError,
                fontWeight: 700,
              }}>
              *
            </Box>{' '}
            are required.
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 8 }}>
        <Grid container spacing={6}>
          {/* Contact form */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Box
              sx={{
                background: (theme) => theme.customColors.lightBg,
                border: (theme) =>
                  `1px solid ${theme.customColors.lightBorder}`,
                borderRadius: '16px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                p: 4,
              }}>
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ alignItems: 'center', mb: 3 }}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: '10px',
                    background: (theme) => `${theme.palette.primary.main}22`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'primary.main',
                  }}>
                  <EmailIcon fontSize="small" />
                </Box>
                <Typography
                  variant="h6"
                  component="h2"
                  sx={{
                    fontWeight: 700,
                    color: (theme) => theme.customColors.lightText,
                  }}>
                  Send us a message
                </Typography>
              </Stack>

              {!submitted && (
                <Alert
                  severity="info"
                  sx={{
                    mb: 3,
                    borderRadius: '10px',
                    alignItems: 'flex-start',
                    // The site theme is dark mode, so the default info Alert
                    // renders dark. Keep it white like the form card.
                    background: (theme) => theme.customColors.lightBg,
                    border: (theme) =>
                      `1px solid ${theme.customColors.lightBorder}`,
                    borderLeft: (theme) =>
                      `4px solid ${theme.customColors.lightAccent}`,
                    color: (theme) => theme.customColors.lightTextSecondary,
                    '& .MuiAlert-icon': {
                      color: (theme) => theme.customColors.lightAccent,
                    },
                  }}>
                  <AlertTitle
                    sx={{
                      fontWeight: 700,
                      color: (theme) => theme.customColors.lightText,
                    }}>
                    Want to list your AI tool?
                  </AlertTitle>
                  We only review new tools through our submit page. Tools sent
                  through this form are not added.
                  <Box sx={{ mt: 1.5 }}>
                    <Button
                      component={Link}
                      href="/submit-tool"
                      size="small"
                      variant="outlined"
                      endIcon={<ArrowForwardIcon />}
                      sx={{
                        fontWeight: 700,
                        borderRadius: '8px',
                        color: (theme) => theme.customColors.lightAccent,
                        borderColor: (theme) => theme.customColors.lightAccent,
                        '&:hover': {
                          borderColor: (theme) =>
                            theme.customColors.lightAccent,
                          background: (theme) =>
                            `${theme.customColors.lightAccent}0F`,
                        },
                      }}>
                      Submit a Tool
                    </Button>
                  </Box>
                </Alert>
              )}

              {submitted ? (
                <Box sx={{ textAlign: 'center', py: 6 }}>
                  <Chip
                    label="Message sent!"
                    sx={{
                      background: (theme) => `${theme.palette.primary.main}22`,
                      color: 'primary.main',
                      fontWeight: 700,
                      fontSize: '1rem',
                      px: 2,
                      py: 3,
                      mb: 2,
                    }}
                  />
                  <Typography
                    variant="body1"
                    sx={{
                      color: (theme) => theme.customColors.lightTextSecondary,
                      mt: 2,
                    }}>
                    Thank you for reaching out. We&apos;ll get back to you as
                    soon as possible.
                  </Typography>
                </Box>
              ) : (
                <Stack spacing={2.5}>
                  {/* Name + Email */}
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label={
                          <>
                            Your name <RequiredMark />
                          </>
                        }
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        fullWidth
                        size="small"
                        sx={textFieldSx}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label={
                          <>
                            Email address <RequiredMark />
                          </>
                        }
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        fullWidth
                        size="small"
                        error={email !== '' && !isValidEmail(email)}
                        helperText={
                          email !== '' && !isValidEmail(email)
                            ? 'Please enter a valid email address'
                            : ''
                        }
                        sx={textFieldSx}
                      />
                    </Grid>
                  </Grid>

                  {/* Company + Reason */}
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Company name"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        fullWidth
                        size="small"
                        sx={textFieldSx}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <FormControl fullWidth size="small">
                        <InputLabel
                          id="contact-reason-label"
                          sx={{
                            color: (theme) =>
                              theme.customColors.lightTextSecondary,
                          }}>
                          <>
                            Reason for contact <RequiredMark />
                          </>
                        </InputLabel>
                        <Select
                          labelId="contact-reason-label"
                          id="contact-reason"
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          label="Reason for contact *"
                          sx={{
                            color: (theme) => theme.customColors.lightText,
                            borderRadius: '10px',
                            background: (theme) => theme.customColors.lightBg,
                            '& fieldset': {
                              borderColor: (theme) =>
                                theme.customColors.lightBorder,
                            },
                            '&:hover fieldset': {
                              borderColor: (theme) =>
                                theme.customColors.lightTextSecondary,
                            },
                            '&.Mui-focused fieldset': {
                              borderColor: 'primary.main',
                            },
                          }}>
                          {contactReasons.map((r) => (
                            <MenuItem key={r} value={r}>
                              {r}
                            </MenuItem>
                          ))}
                        </Select>
                        {!reason && (
                          <FormHelperText
                            sx={{
                              color: (theme) =>
                                theme.customColors.lightTextSecondary,
                            }}>
                            Please select a reason
                          </FormHelperText>
                        )}
                      </FormControl>
                    </Grid>
                  </Grid>

                  {isNewToolReason ? (
                    <Box
                      sx={{
                        border: (theme) =>
                          `1px solid ${theme.customColors.lightBorder}`,
                        borderRadius: '12px',
                        background: (theme) => theme.customColors.lightBgAlt,
                        p: 3,
                      }}>
                      <Typography
                        variant="body1"
                        sx={{
                          fontWeight: 700,
                          color: (theme) => theme.customColors.lightText,
                          mb: 1,
                        }}>
                        Please use our submit page
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          color: (theme) =>
                            theme.customColors.lightTextSecondary,
                          lineHeight: 1.7,
                          mb: 2,
                        }}>
                        New tools are only reviewed through the Submit a Tool
                        page. It takes a few minutes, and you can follow the
                        review status in your dashboard.
                      </Typography>
                      <Button
                        component={Link}
                        href="/submit-tool"
                        variant="contained"
                        endIcon={<ArrowForwardIcon />}
                        sx={{
                          fontWeight: 700,
                          borderRadius: '10px',
                          px: 3,
                          background: (theme) =>
                            `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                          color: '#fff',
                          '&:hover': {
                            background: (theme) =>
                              `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
                          },
                        }}>
                        Go to Submit a Tool
                      </Button>
                    </Box>
                  ) : (
                    <>
                      {/* Message */}
                      <TextField
                        label={
                          <>
                            Message <RequiredMark />
                          </>
                        }
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        fullWidth
                        multiline
                        rows={6}
                        sx={textFieldSx}
                      />

                      {/* Honeypot: off-screen and skipped by keyboard and
                          screen readers, so only bots fill it in. */}
                      <Box
                        aria-hidden="true"
                        sx={{
                          position: 'absolute',
                          left: '-10000px',
                          width: '1px',
                          height: '1px',
                          overflow: 'hidden',
                        }}>
                        <label htmlFor="contact-website">Website</label>
                        <input
                          id="contact-website"
                          name="website"
                          type="text"
                          tabIndex={-1}
                          autoComplete="off"
                          value={website}
                          onChange={(e) => setWebsite(e.target.value)}
                        />
                      </Box>

                      {TURNSTILE_SITE_KEY ? (
                        <Turnstile
                          ref={turnstileRef}
                          siteKey={TURNSTILE_SITE_KEY}
                          options={{ theme: 'light' }}
                          onSuccess={(token) => setTurnstileToken(token)}
                          onExpire={() => setTurnstileToken('')}
                          onError={() => setTurnstileToken('')}
                        />
                      ) : (
                        <Typography
                          variant="body2"
                          sx={{
                            color: (theme) => theme.customColors.lightError,
                          }}>
                          The contact form is temporarily unavailable. Please
                          try again later.
                        </Typography>
                      )}

                      <Button
                        onClick={handleSubmit}
                        variant="contained"
                        disabled={!isFormValid || sending}
                        endIcon={<SendIcon />}
                        sx={{
                          fontWeight: 700,
                          borderRadius: '10px',
                          alignSelf: 'flex-start',
                          px: 4,
                          background: (theme) =>
                            `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                          color: '#fff',
                          '&:hover': {
                            background: (theme) =>
                              `linear-gradient(135deg, ${theme.palette.primary.dark}, ${theme.palette.secondary.dark})`,
                          },
                          '&.Mui-disabled': {
                            background: 'rgba(255,255,255,0.08)',
                            color: 'text.secondary',
                          },
                        }}>
                        {sending ? 'Sending...' : 'Send Message'}
                      </Button>
                    </>
                  )}

                  {error && (
                    <Typography
                      variant="body2"
                      sx={{ color: (theme) => theme.customColors.lightError }}>
                      {error}
                    </Typography>
                  )}
                </Stack>
              )}
            </Box>
          </Grid>

          {/* FAQ */}
          <Grid size={{ xs: 12, md: 6 }}>
            <Typography
              variant="h5"
              component="h2"
              sx={{
                fontWeight: 800,
                color: (theme) => theme.customColors.lightText,
                mb: 3,
              }}>
              Frequently Asked Questions
            </Typography>
            <Stack spacing={1}>
              {faqs.map((faq, index) => (
                <Accordion
                  key={index}
                  elevation={0}
                  sx={{
                    background: (theme) => theme.customColors.lightBg,
                    border: (theme) =>
                      `1px solid ${theme.customColors.lightBorder}`,
                    borderRadius: '12px !important',
                    '&:before': { display: 'none' },
                    '&.Mui-expanded': {
                      borderColor: (theme) => theme.palette.primary.main,
                    },
                  }}>
                  <AccordionSummary
                    expandIcon={
                      <ExpandMoreIcon
                        sx={{
                          color: (theme) =>
                            theme.customColors.lightTextSecondary,
                        }}
                      />
                    }>
                    <Typography
                      variant="body1"
                      sx={{
                        fontWeight: 600,
                        color: (theme) => theme.customColors.lightText,
                      }}>
                      {faq.question}
                    </Typography>
                  </AccordionSummary>
                  <AccordionDetails>
                    <Typography
                      variant="body2"
                      sx={{
                        color: (theme) => theme.customColors.lightTextSecondary,
                        lineHeight: 1.8,
                      }}>
                      {faq.answer}
                    </Typography>
                  </AccordionDetails>
                </Accordion>
              ))}
            </Stack>
          </Grid>
        </Grid>
      </Container>
    </Box>
  )
}
