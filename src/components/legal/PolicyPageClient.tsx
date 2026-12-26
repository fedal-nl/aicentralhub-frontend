'use client'

import { Fragment, ReactNode } from 'react'
import Link from 'next/link'
import { Box, Container, Typography, Stack } from '@mui/material'

interface Section {
  title: string
  content: string[]
}

interface PolicyContent {
  title: string
  lastUpdated: string
  introduction: string
  sections: Section[]
}

interface Props {
  content: PolicyContent
}

const LINK_COLOR = '#0E7490' // theme.customColors.lightAccent
const MARKDOWN_LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g

// Paragraphs are plain strings. A [label](href) in the text becomes a link:
// internal paths use next/link, anything else opens in a new tab.
function renderParagraph(text: string): ReactNode {
  const parts: ReactNode[] = []
  let last = 0
  for (const match of text.matchAll(MARKDOWN_LINK)) {
    const [whole, label, href] = match
    const start = match.index ?? 0
    if (start > last) parts.push(text.slice(last, start))
    parts.push(
      href.startsWith('/') ? (
        <Link key={start} href={href} style={{ color: LINK_COLOR }}>
          {label}
        </Link>
      ) : (
        <a
          key={start}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: LINK_COLOR }}>
          {label}
        </a>
      ),
    )
    last = start + whole.length
  }
  if (last < text.length) parts.push(text.slice(last))
  return <Fragment>{parts}</Fragment>
}

export default function PolicyPageClient({ content }: Props) {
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
        <Container maxWidth="md">
          <Typography
            variant="overline"
            sx={{
              color: (theme) => theme.customColors.lightAccent,
              fontWeight: 700,
              letterSpacing: '0.15em',
            }}>
            Legal
          </Typography>
          <Typography
            variant="h3"
            sx={{
              fontWeight: 800,
              color: (theme) => theme.customColors.lightText,
              mt: 0.5,
            }}>
            {content.title}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              mt: 1,
            }}>
            Last updated: {content.lastUpdated}
          </Typography>
        </Container>
      </Box>

      {/* Content */}
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Box
          sx={{
            background: (theme) => theme.customColors.lightBg,
            border: (theme) => `1px solid ${theme.customColors.lightBorder}`,
            borderRadius: '16px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            p: { xs: 3, md: 6 },
          }}>
          {/* Introduction */}
          <Typography
            variant="body1"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              lineHeight: 1.9,
              mb: 5,
            }}>
            {content.introduction}
          </Typography>

          {/* Sections */}
          <Stack spacing={5}>
            {content.sections.map((section, index) => (
              <Box key={index}>
                <Typography
                  variant="h6"
                  sx={{
                    fontWeight: 700,
                    color: (theme) => theme.customColors.lightText,
                    mb: 2,
                  }}>
                  {index + 1}. {section.title}
                </Typography>
                <Stack spacing={1.5}>
                  {section.content.map((paragraph, i) => (
                    <Typography
                      key={i}
                      variant="body2"
                      sx={{
                        color: (theme) => theme.customColors.lightTextSecondary,
                        lineHeight: 1.9,
                      }}>
                      {renderParagraph(paragraph)}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            ))}
          </Stack>
        </Box>
      </Container>
    </Box>
  )
}
