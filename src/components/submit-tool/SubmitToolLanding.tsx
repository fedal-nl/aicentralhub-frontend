'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Box, Button, Container, Grid, Stack, Typography } from '@mui/material'
import { Theme } from '@mui/material/styles'
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined'
import BlockIcon from '@mui/icons-material/Block'

// Public landing page for /submit-tool, shown to visitors without a session
// (and to search engines). Signed-in users get the form instead.
//
// The listing rules mirror the team's review checklist. Keep them in sync
// when the checklist changes.

const CALLBACK = encodeURIComponent('/submit-tool')

const steps = [
  {
    title: 'Sign in',
    text: 'Log in or create a free account with Google or GitHub. It takes a few seconds.',
  },
  {
    title: 'Submit your tool',
    text: 'Add the name, website, category, pricing, a short and a full description, and a logo.',
  },
  {
    title: 'We review it',
    text: 'Our team checks every submission, usually within 3-5 business days. You can follow the status in your dashboard.',
  },
]

const accepted = [
  'AI is a core part of the product, not just a buzzword',
  'The tool is live and people can use or try it today',
  'The link goes to the official website (no affiliate, tracking or redirect links)',
  'The website shows who runs it, with contact details, terms and a privacy policy',
  'The description is accurate and the category fits',
]

const rejected = [
  'Adult content, gambling or illegal products',
  'Deepfakes, impersonation or cloning of real people without consent',
  'Tools built for fraud, fake reviews, academic cheating or piracy',
  'Spam, malware or copies of existing tools',
]

const faqs = [
  {
    q: 'Is listing my tool free?',
    a: 'Yes. Submitting and listing a tool on AI CentralHub is free.',
  },
  {
    q: 'How long does the review take?',
    a: 'Usually 3-5 business days. The status of each submission is shown in your dashboard.',
  },
  {
    q: 'Can I submit more than one tool?',
    a: 'Yes. Each tool is reviewed on its own, and you get feedback on every submission.',
  },
  {
    q: 'What happens if my tool is not approved?',
    a: 'You will see the reason in your dashboard, so you know what to fix.',
  },
  {
    q: 'Can a listed tool be removed later?',
    a: 'Yes. We may edit or remove a listing if the tool no longer meets our listing criteria, stops working or receives complaints we consider valid. See our Terms of Use for details.',
  },
  {
    q: 'My tool is already listed. How do I update it?',
    a: "Use the contact form and choose 'Existing Tool Update Request'. Tell us the tool name and what needs to change.",
  },
]

const cardSx = {
  background: (theme: Theme) => theme.customColors.lightBg,
  border: (theme: Theme) => `1px solid ${theme.customColors.lightBorder}`,
  borderRadius: '16px',
  boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  p: { xs: 3, md: 4 },
  height: '100%',
}

const headingSx = {
  fontWeight: 800,
  color: (theme: Theme) => theme.customColors.lightText,
  mb: 3,
}

const textSx = {
  color: (theme: Theme) => theme.customColors.lightTextSecondary,
  lineHeight: 1.8,
}

export default function SubmitToolLanding() {
  const router = useRouter()

  // Buttons, not links: an <a href="/login?callbackUrl=…"> gives crawlers an
  // extra noindex URL to fetch.
  const goToLogin = () => router.push(`/login?callbackUrl=${CALLBACK}`)
  const goToSignup = () => router.push(`/signup?callbackUrl=${CALLBACK}`)

  return (
    <Box
      sx={{
        background: (theme) => theme.customColors.lightBgAlt,
        minHeight: '100vh',
      }}>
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
            Free listing
          </Typography>
          <Typography
            variant="h3"
            component="h1"
            sx={{
              fontWeight: 800,
              color: (theme) => theme.customColors.lightText,
              mt: 0.5,
            }}>
            Submit your AI tool
          </Typography>
          <Typography variant="body1" sx={{ ...textSx, mt: 1, maxWidth: 640 }}>
            Get your AI tool listed on AI CentralHub for free. Every
            submission is reviewed by our team, so the directory stays useful
            for the people looking for tools like yours.
          </Typography>
          {/* Stacked full-width on phones, side by side from sm up. gap
              instead of spacing: spacing adds a left margin to the second
              button, which shifted it right when the row wrapped. */}
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            sx={{
              mt: 4,
              gap: 2,
              alignItems: { xs: 'stretch', sm: 'center' },
              maxWidth: { xs: 400, sm: 'none' },
            }}>
            <Button
              onClick={goToLogin}
              variant="contained"
              size="large"
              sx={{
                fontWeight: 700,
                borderRadius: '10px',
                px: 4,
                background: (theme) =>
                  `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
                color: '#fff',
              }}>
              Sign in to submit
            </Button>
            <Button
              onClick={goToSignup}
              variant="outlined"
              size="large"
              sx={{
                fontWeight: 700,
                borderRadius: '10px',
                px: 4,
                borderColor: (theme) => theme.customColors.lightBorder,
                color: (theme) => theme.customColors.lightText,
                '&:hover': {
                  borderColor: (theme) => theme.customColors.lightAccent,
                  color: (theme) => theme.customColors.lightAccent,
                },
              }}>
              Create a free account
            </Button>
          </Stack>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 8 }}>
        {/* How it works */}
        <Typography variant="h5" component="h2" sx={headingSx}>
          How it works
        </Typography>
        <Grid container spacing={3} sx={{ mb: 8 }}>
          {steps.map((step, index) => (
            <Grid key={step.title} size={{ xs: 12, md: 4 }}>
              <Box sx={cardSx}>
                <Typography
                  variant="overline"
                  sx={{
                    color: (theme) => theme.customColors.lightAccent,
                    fontWeight: 700,
                  }}>
                  Step {index + 1}
                </Typography>
                <Typography
                  variant="h6"
                  component="h3"
                  sx={{
                    fontWeight: 700,
                    color: (theme) => theme.customColors.lightText,
                    mb: 1,
                  }}>
                  {step.title}
                </Typography>
                <Typography variant="body2" sx={textSx}>
                  {step.text}
                </Typography>
              </Box>
            </Grid>
          ))}
        </Grid>

        {/* Listing rules */}
        <Typography variant="h5" component="h2" sx={headingSx}>
          What we list
        </Typography>
        <Grid container spacing={3} sx={{ mb: 8 }}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Box sx={cardSx}>
              <Typography
                variant="h6"
                component="h3"
                sx={{
                  fontWeight: 700,
                  color: (theme) => theme.customColors.lightText,
                  mb: 2,
                }}>
                We approve tools when
              </Typography>
              <Stack spacing={1.5}>
                {accepted.map((item) => (
                  <Stack
                    key={item}
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: 'flex-start' }}>
                    <CheckCircleOutlinedIcon
                      fontSize="small"
                      sx={{
                        mt: '3px',
                        color: (theme) => theme.customColors.lightSuccess,
                      }}
                    />
                    <Typography variant="body2" sx={textSx}>
                      {item}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <Box sx={cardSx}>
              <Typography
                variant="h6"
                component="h3"
                sx={{
                  fontWeight: 700,
                  color: (theme) => theme.customColors.lightText,
                  mb: 2,
                }}>
                We don&apos;t list
              </Typography>
              <Stack spacing={1.5}>
                {rejected.map((item) => (
                  <Stack
                    key={item}
                    direction="row"
                    spacing={1.5}
                    sx={{ alignItems: 'flex-start' }}>
                    <BlockIcon
                      fontSize="small"
                      sx={{
                        mt: '3px',
                        color: (theme) => theme.customColors.lightError,
                      }}
                    />
                    <Typography variant="body2" sx={textSx}>
                      {item}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Box>
          </Grid>
        </Grid>

        {/* FAQ */}
        <Typography variant="h5" component="h2" sx={headingSx}>
          Frequently asked questions
        </Typography>
        <Stack spacing={2} sx={{ maxWidth: 800, mb: 8 }}>
          {faqs.map((faq) => (
            <Box key={faq.q} sx={{ ...cardSx, height: 'auto', p: 3 }}>
              <Typography
                variant="subtitle1"
                component="h3"
                sx={{
                  fontWeight: 700,
                  color: (theme) => theme.customColors.lightText,
                  mb: 0.5,
                }}>
                {faq.q}
              </Typography>
              <Typography variant="body2" sx={textSx}>
                {faq.a}
              </Typography>
            </Box>
          ))}
        </Stack>

        {/* Closing call to action */}
        <Box sx={{ ...cardSx, height: 'auto', textAlign: 'center' }}>
          <Typography variant="h5" component="h2" sx={{ ...headingSx, mb: 1 }}>
            Ready to submit your tool?
          </Typography>
          <Typography variant="body1" sx={{ ...textSx, mb: 3 }}>
            Questions first? Use the{' '}
            <Box
              component={Link}
              href="/contact"
              sx={{
                color: (theme) => theme.customColors.lightAccent,
                fontWeight: 600,
              }}>
              contact form
            </Box>
            .
          </Typography>
          <Button
            onClick={goToLogin}
            variant="contained"
            size="large"
            sx={{
              fontWeight: 700,
              borderRadius: '10px',
              px: 4,
              background: (theme) =>
                `linear-gradient(135deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
              color: '#fff',
            }}>
            Sign in to submit
          </Button>
        </Box>
      </Container>
    </Box>
  )
}
