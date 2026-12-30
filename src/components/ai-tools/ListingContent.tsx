'use client'

import Link from 'next/link'
import {
  SxProps,
  Theme,
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'
import Markdown from '@/components/common/Markdown'
import {
  LISTING_COMPARISON_ID,
  LISTING_GUIDE_ID,
  type ListingContent,
} from '@/content/listingContent'

// Short intro shown under the heading of a category/subcategory page.
export function ListingIntro({ content }: { content?: ListingContent }) {
  if (!content?.intro) return null
  return (
    <Box sx={{ mt: 2, maxWidth: 880 }}>
      <Markdown content={content.intro} topHeading={2} />
    </Box>
  )
}

// Comparison table shown below the tool grid, full container width.
// Rendered as a real <table> (caption, column and row headers) so it's
// readable by screen readers and search engines. On small screens it
// scrolls sideways with the tool column kept in view.
//
// The theme's palette is dark mode, so every colour here is set explicitly
// from the light-section tokens instead of relying on MUI's Table defaults.

type StatusTone = 'yes' | 'partly' | 'other'

function statusTone(value: string): StatusTone {
  const v = value.trim().toLowerCase()
  if (v.startsWith('yes')) return 'yes'
  if (v.startsWith('limited') || v.startsWith('partly')) return 'partly'
  return 'other'
}

// Text colours meet 4.5:1 on their tinted backgrounds.
const statusColours: Record<StatusTone, { color: string; background: string }> =
  {
    yes: { color: '#15803D', background: 'rgba(21,128,61,0.10)' },
    partly: { color: '#B45309', background: 'rgba(180,83,9,0.10)' },
    other: { color: '#5B6678', background: 'rgba(0,0,0,0.05)' },
  }

function StatusPill({ value }: { value: string }) {
  const tone = statusColours[statusTone(value)]
  return (
    <Box
      component="span"
      sx={{
        display: 'inline-block',
        px: 1.25,
        py: 0.4,
        borderRadius: '999px',
        fontSize: '0.8125rem',
        fontWeight: 600,
        lineHeight: 1.4,
        color: tone.color,
        background: tone.background,
      }}>
      {value}
    </Box>
  )
}

export function ListingComparisonTable({
  content,
}: {
  content?: ListingContent
}) {
  const comparison = content?.comparison
  if (!comparison || comparison.rows.length === 0) return null

  const cellSx: SxProps<Theme> = {
    py: 2,
    px: 2.5,
    verticalAlign: 'top',
    borderBottom: (theme) => `1px solid ${theme.customColors.lightBorder}`,
    color: (theme) => theme.customColors.lightText,
    fontSize: '0.9rem',
    lineHeight: 1.55,
  }

  const headCellSx: SxProps<Theme> = {
    ...cellSx,
    py: 1.5,
    fontSize: '0.75rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    whiteSpace: 'nowrap',
    color: (theme) => theme.customColors.lightTextSecondary,
    background: (theme) => theme.customColors.lightBgAlt,
  }

  // Keeps the tool name visible while the rest scrolls on small screens.
  const stickySx: SxProps<Theme> = {
    position: 'sticky',
    left: 0,
    zIndex: 1,
    borderRight: (theme) => `1px solid ${theme.customColors.lightBorder}`,
  }

  return (
    <Box
      component="section"
      id={LISTING_COMPARISON_ID}
      // Leaves room for the sticky navbar when jumped to via #comparison.
      sx={{ mt: 10, scrollMarginTop: '96px' }}>
      <Typography
        variant="h5"
        component="h2"
        sx={{
          fontWeight: 800,
          color: (theme) => theme.customColors.lightText,
        }}>
        {comparison.heading}
      </Typography>
      {comparison.intro && (
        <Typography
          variant="body1"
          sx={{
            color: (theme) => theme.customColors.lightTextSecondary,
            mt: 1,
            maxWidth: 880,
          }}>
          {comparison.intro}
        </Typography>
      )}

      <TableContainer
        sx={{
          mt: 3,
          background: (theme) => theme.customColors.lightBg,
          border: (theme) => `1px solid ${theme.customColors.lightBorder}`,
          borderRadius: '16px',
          boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
          overflowX: 'auto',
        }}>
        <Table sx={{ minWidth: 900, tableLayout: 'fixed' }}>
          <caption
            style={{
              position: 'absolute',
              width: 1,
              height: 1,
              overflow: 'hidden',
              clip: 'rect(0 0 0 0)',
              whiteSpace: 'nowrap',
            }}>
            {comparison.caption}
          </caption>
          <colgroup>
            <col style={{ width: '20%' }} />
            {comparison.columns.map((column) => (
              <col key={column.label} />
            ))}
          </colgroup>
          <TableHead>
            <TableRow>
              <TableCell
                component="th"
                scope="col"
                sx={[headCellSx, stickySx] as SxProps<Theme>}>
                Tool
              </TableCell>
              {comparison.columns.map((column) => (
                <TableCell
                  key={column.label}
                  component="th"
                  scope="col"
                  sx={headCellSx}>
                  {column.label}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {comparison.rows.map((row) => (
              <TableRow
                key={row.slug}
                sx={{
                  '&:last-child > *': { borderBottom: 0 },
                  '&:hover > *': {
                    background: (theme) => theme.customColors.lightBgAlt,
                  },
                }}>
                <TableCell
                  component="th"
                  scope="row"
                  sx={
                    [
                      cellSx,
                      stickySx,
                      {
                        background: (theme: Theme) =>
                          theme.customColors.lightBg,
                      },
                    ] as SxProps<Theme>
                  }>
                  <Link
                    href={`/tool/${row.slug}`}
                    style={{
                      color: '#0E7490',
                      fontWeight: 700,
                      fontSize: '1rem',
                    }}>
                    {row.name}
                  </Link>
                  {row.bestFor && (
                    <Typography
                      variant="body2"
                      component="span"
                      sx={{
                        display: 'block',
                        mt: 0.5,
                        color: (theme) =>
                          theme.customColors.lightTextSecondary,
                      }}>
                      Best for: {row.bestFor}
                    </Typography>
                  )}
                </TableCell>
                {row.cells.map((cell, i) => {
                  const column = comparison.columns[i]
                  return (
                    <TableCell
                      key={`${row.slug}-${column?.label ?? i}`}
                      sx={cellSx}>
                      {column?.status ? <StatusPill value={cell} /> : cell}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>

      {comparison.note && (
        <Typography
          variant="caption"
          component="p"
          sx={{
            color: (theme) => theme.customColors.lightTextSecondary,
            mt: 1.5,
          }}>
          {comparison.note}
        </Typography>
      )}
    </Box>
  )
}

// Longer guide and FAQs shown below the tool grid.
export function ListingGuide({ content }: { content?: ListingContent }) {
  if (!content?.guide && !content?.faqs?.length) return null

  return (
    <Box
      component="section"
      id={LISTING_GUIDE_ID}
      sx={{
        mt: 10,
        pt: 6,
        scrollMarginTop: '96px',
        borderTop: (theme) =>
          `1px solid ${theme.customColors.lightBorderSubtle}`,
        maxWidth: 880,
      }}>
      {content.guide && <Markdown content={content.guide} topHeading={2} />}

      {content.faqs && content.faqs.length > 0 && (
        <Box sx={{ mt: content.guide ? 4 : 0 }}>
          <Typography
            variant="h5"
            component="h2"
            sx={{
              fontWeight: 700,
              color: (theme) => theme.customColors.lightText,
              mt: 3,
              mb: 1.5,
            }}>
            Frequently asked questions
          </Typography>
          {content.faqs.map((faq) => (
            <Box key={faq.question} sx={{ mb: 2.5 }}>
              <Typography
                variant="subtitle1"
                component="h3"
                sx={{
                  fontWeight: 700,
                  color: (theme) => theme.customColors.lightText,
                  mb: 0.5,
                }}>
                {faq.question}
              </Typography>
              <Markdown content={faq.answer} />
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}
