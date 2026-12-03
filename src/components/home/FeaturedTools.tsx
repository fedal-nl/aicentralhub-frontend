'use client'

import Link from 'next/link'
import { Box, Container, Typography, Button, Stack } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { Tool } from '@/types/tool'
import ToolCard from '@/components/tool/ToolCard'

interface FeaturedToolsProps {
  // null = the server-side fetch failed
  tools: Tool[] | null
}

export default function FeaturedTools({ tools }: FeaturedToolsProps) {
  return (
    <Box sx={{ py: 10, background: (theme) => theme.customColors.lightBgAlt }}>
      <Container maxWidth="xl">
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'flex-start', sm: 'center' },
            mb: 5,
          }}>
          <Box>
            <Typography
              variant="overline"
              sx={{
                color: (theme) => theme.customColors.lightAccent,
                fontWeight: 700,
                letterSpacing: '0.15em',
              }}>
              Hand-picked
            </Typography>
            <Typography
              variant="h4"
              component="h2"
              sx={{
                fontWeight: 800,
                color: (theme) => theme.customColors.lightText,
                mt: 0.5,
              }}>
              Featured AI Tools
            </Typography>
          </Box>
          <Button
            component={Link}
            href="/ai-tools"
            endIcon={<ArrowForwardIcon />}
            sx={{
              color: (theme) => theme.customColors.lightAccent,
              mt: { xs: 2, sm: 0 },
              '&:hover': {
                background: (theme) => `${theme.customColors.lightAccent}11`,
              },
            }}>
            View all tools
          </Button>
        </Stack>

        {tools === null ? (
          <Typography
            variant="body2"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              textAlign: 'center',
              py: 4,
            }}>
            Unable to load featured tools right now. Please try again later.
          </Typography>
        ) : tools.length === 0 ? (
          <Typography
            variant="body2"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              textAlign: 'center',
              py: 4,
            }}>
            No featured tools available yet.
          </Typography>
        ) : (
          <Box
            sx={{
              display: 'flex',
              gap: 2.5,
              overflowX: 'auto',
              pb: 2,
              pt: 1,
              scrollbarWidth: 'none',
              '&::-webkit-scrollbar': { display: 'none' },
            }}>
            {tools.map((tool) => (
              <Box
                key={tool.id}
                sx={{ minWidth: 260, maxWidth: 260, flexShrink: 0 }}>
                <ToolCard tool={tool} headingComponent="h3" />
              </Box>
            ))}
          </Box>
        )}
      </Container>
    </Box>
  )
}
