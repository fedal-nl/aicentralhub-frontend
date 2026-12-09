'use client'

import Link from 'next/link'
import { Box, Typography } from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { ToolIndexEntry } from '@/types/tool'

interface Props {
  title: string
  tools: ToolIndexEntry[]
}

// Groups tools by first letter. Names that don't start with A–Z (digits,
// symbols) go under '#', listed first.
function groupByLetter(tools: ToolIndexEntry[]) {
  const groups = new Map<string, ToolIndexEntry[]>()
  for (const tool of tools) {
    const first = tool.name.trim().charAt(0).toUpperCase()
    const key = /[A-Z]/.test(first) ? first : '#'
    const list = groups.get(key) ?? []
    list.push(tool)
    groups.set(key, list)
  }
  return Array.from(groups.entries()).sort(([a], [b]) => {
    if (a === '#') return -1
    if (b === '#') return 1
    return a.localeCompare(b)
  })
}

const anchorId = (letter: string) =>
  `tool-index-${letter === '#' ? 'num' : letter.toLowerCase()}`

// A–Z list of every tool in a category or subcategory.
//
// Rendered in the server HTML so crawlers can reach every tool page through a
// real <a href> (the card grid above paginates client-side, which crawlers
// can't follow). Collapsed by default with a native <details> element: the
// links stay in the HTML for crawlers, but the page doesn't turn into a wall
// of hundreds of names for visitors.
export default function ToolIndex({ title, tools }: Props) {
  if (tools.length === 0) return null

  const groups = groupByLetter(tools)

  return (
    <Box
      component="details"
      sx={{
        mt: 8,
        background: (theme) => theme.customColors.lightBg,
        border: (theme) => `1px solid ${theme.customColors.lightBorder}`,
        borderRadius: 2,
        '&[open] .tool-index-chevron': { transform: 'rotate(90deg)' },
      }}>
      <Box
        component="summary"
        sx={{
          listStyle: 'none',
          '&::-webkit-details-marker': { display: 'none' },
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          px: 3,
          py: 2,
          '&:hover h2': { color: (theme) => theme.customColors.lightAccent },
        }}>
        <ChevronRightIcon
          className="tool-index-chevron"
          sx={{
            color: (theme) => theme.customColors.lightTextSecondary,
            transition: 'transform 0.2s',
          }}
        />
        <Typography
          variant="subtitle1"
          component="h2"
          sx={{
            fontWeight: 700,
            color: (theme) => theme.customColors.lightText,
            transition: 'color 0.2s',
          }}>
          {title}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            color: (theme) => theme.customColors.lightTextSecondary,
            ml: 'auto',
          }}>
          {tools.length.toLocaleString()} tools
        </Typography>
      </Box>

      <Box
        sx={{
          px: 3,
          pb: 3,
          borderTop: (theme) =>
            `1px solid ${theme.customColors.lightBorderSubtle}`,
        }}>
        {/* Letter jump bar */}
        <Box
          component="nav"
          aria-label="Jump to letter"
          sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, py: 2 }}>
          {groups.map(([letter]) => (
            <Box
              key={letter}
              component="a"
              href={`#${anchorId(letter)}`}
              sx={{
                minWidth: 28,
                height: 28,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: 1,
                fontSize: '0.8rem',
                fontWeight: 600,
                textDecoration: 'none',
                color: (theme) => theme.customColors.lightAccent,
                border: (theme) => `1px solid ${theme.customColors.lightBorder}`,
                '&:hover': {
                  background: (theme) => `${theme.palette.primary.main}22`,
                },
              }}>
              {letter}
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            columnCount: { xs: 1, sm: 2, md: 3, lg: 4 },
            columnGap: 4,
          }}>
          {groups.map(([letter, items]) => (
            <Box key={letter} id={anchorId(letter)} sx={{ mb: 2 }}>
              <Typography
                variant="subtitle2"
                component="h3"
                sx={{
                  fontWeight: 700,
                  color: (theme) => theme.customColors.lightAccent,
                  mb: 0.5,
                  breakAfter: 'avoid',
                }}>
                {letter}
              </Typography>
              <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {items.map((tool) => (
                  <Box
                    component="li"
                    key={tool.slug}
                    sx={{ py: 0.25, breakInside: 'avoid' }}>
                    {/* prefetch off: hundreds of links would otherwise each
                        trigger a prefetch request to the server. */}
                    <Typography
                      component={Link}
                      href={`/tool/${tool.slug}`}
                      prefetch={false}
                      variant="body2"
                      sx={{
                        color: (theme) =>
                          theme.customColors.lightTextSecondary,
                        textDecoration: 'none',
                        '&:hover': {
                          color: (theme) => theme.customColors.lightAccent,
                          textDecoration: 'underline',
                        },
                      }}>
                      {tool.name}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  )
}
