'use client'

import Link from 'next/link'
import {
  Box,
  Container,
  Typography,
  Button,
  Stack,
  Divider,
} from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import { Tool } from '@/types/tool'
import ToolListRow from '@/components/tool/ToolListRow'

interface RecentToolsProps {
  // null = the server-side fetch failed
  tools: Tool[] | null
}

export default function RecentTools({ tools }: RecentToolsProps) {
  return (
    <Box
      sx={{
        py: 10,
        background: (theme) => theme.customColors.lightBg,
        borderTop: (theme) =>
          `1px solid ${theme.customColors.lightBorderSubtle}`,
      }}>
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
              Fresh picks
            </Typography>
            <Typography
              variant="h4"
              component="h2"
              sx={{
                fontWeight: 800,
                color: (theme) => theme.customColors.lightText,
                mt: 0.5,
              }}>
              Recently Added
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
            Unable to load recently added tools right now. Please try again
            later.
          </Typography>
        ) : tools.length === 0 ? (
          <Typography
            variant="body2"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              textAlign: 'center',
              py: 4,
            }}>
            No tools available yet.
          </Typography>
        ) : (
          <Box
            sx={{
              background: (theme) => theme.customColors.lightBgAlt,
              border: (theme) =>
                `1px solid ${theme.customColors.lightBorderSubtle}`,
              borderRadius: '16px',
              overflow: 'hidden',
            }}>
            {tools.map((tool, index) => (
              <Box key={tool.id}>
                <ToolListRow
                  tool={tool}
                  index={index}
                  isNew
                  secondaryLabel={tool.subcategory}
                  headingComponent="h3"
                />
                {index < tools.length - 1 && (
                  <Divider
                    sx={{
                      borderColor: (theme) =>
                        theme.customColors.lightBorderSubtle,
                    }}
                  />
                )}
              </Box>
            ))}
          </Box>
        )}
      </Container>
    </Box>
  )
}
