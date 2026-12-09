'use client'

import { Box, Typography } from '@mui/material'
import Markdown from '@/components/common/Markdown'
import type { ListingContent } from '@/content/listingContent'

// Short intro shown under the heading of a category/subcategory page.
export function ListingIntro({ content }: { content?: ListingContent }) {
  if (!content?.intro) return null
  return (
    <Box sx={{ mt: 2, maxWidth: 880 }}>
      <Markdown content={content.intro} topHeading={2} />
    </Box>
  )
}

// Longer guide and FAQs shown below the tool grid.
export function ListingGuide({ content }: { content?: ListingContent }) {
  if (!content?.guide && !content?.faqs?.length) return null

  return (
    <Box
      component="section"
      sx={{
        mt: 10,
        pt: 6,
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
