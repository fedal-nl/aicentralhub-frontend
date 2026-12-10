'use client'

import { ReactNode } from 'react'
import Link from 'next/link'
import { Box, Typography } from '@mui/material'

// Small, dependency-free Markdown renderer for admin-written content (tool
// long descriptions, listing-page intros). It builds React elements directly
// and never injects HTML, so content from the backend can't add scripts or
// markup.
//
// Supported: paragraphs, single line breaks, # headings, - / * / + bullet
// lists, 1. numbered lists, --- rules, **bold**, __bold__, *italic*, `code`
// and [links](url). Line endings are normalised first, because the Django
// admin textarea saves \r\n — that is why splitting on '\n\n' never matched.

type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'paragraph'; lines: string[] }
  | { type: 'rule' }

export function parseMarkdownBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let paragraph: string[] = []
  let list: { ordered: boolean; items: string[] } | null = null

  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: 'paragraph', lines: paragraph })
    paragraph = []
  }
  const flushList = () => {
    if (list) blocks.push({ type: 'list', ...list })
    list = null
  }

  for (const raw of lines) {
    const line = raw.trimEnd()

    if (!line.trim()) {
      flushParagraph()
      flushList()
      continue
    }

    if (/^\s{0,3}([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flushParagraph()
      flushList()
      blocks.push({ type: 'rule' })
      continue
    }

    const heading = /^\s{0,3}(#{1,6})\s+(.*?)\s*#*$/.exec(line)
    if (heading) {
      flushParagraph()
      flushList()
      blocks.push({
        type: 'heading',
        level: heading[1].length,
        text: heading[2],
      })
      continue
    }

    const bullet = /^\s*[-*+]\s+(.*)$/.exec(line)
    const numbered = /^\s*\d+[.)]\s+(.*)$/.exec(line)
    if (bullet || numbered) {
      flushParagraph()
      const ordered = Boolean(numbered)
      if (list && list.ordered !== ordered) flushList()
      if (!list) list = { ordered, items: [] }
      list.items.push((bullet ?? numbered)![1])
      continue
    }

    // An indented line right after a list item continues that item.
    if (list) {
      if (/^\s+/.test(raw)) {
        list.items[list.items.length - 1] += ` ${line.trim()}`
        continue
      }
      flushList()
    }

    paragraph.push(line.trim())
  }

  flushParagraph()
  flushList()
  return blocks
}

// A same-site path like /tool/slug. '//host' and '/\host' are excluded: browsers
// treat them as links to another site (protocol-relative URLs).
const isInternalPath = (href: string) => /^\/(?![\/\\])/.test(href)

// Only same-site paths, http(s) and mailto. Anything else (javascript:,
// data:, protocol-relative //host …) is rendered as plain text.
const isSafeHref = (href: string) =>
  isInternalPath(href) || /^(https?:\/\/|mailto:)/i.test(href)

function renderInline(
  text: string,
  keyPrefix: string,
  allowLinks: boolean,
): ReactNode[] {
  // A fresh regex per call: the pattern is global and this function recurses,
  // so a shared instance would have its lastIndex clobbered.
  const pattern =
    /\*\*(.+?)\*\*|__(.+?)__|\*([^*\s][^*]*?)\*|`([^`]+?)`|\[([^\]]+)\]\(([^)\s]+)\)/g
  const nodes: ReactNode[] = []
  let last = 0
  let match: RegExpExecArray | null
  let i = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    const key = `${keyPrefix}-${i++}`
    const [, bold, boldAlt, italic, code, linkText, href] = match

    if (bold !== undefined || boldAlt !== undefined) {
      nodes.push(
        <strong key={key}>
          {renderInline(bold ?? boldAlt, key, allowLinks)}
        </strong>,
      )
    } else if (italic !== undefined) {
      nodes.push(<em key={key}>{renderInline(italic, key, allowLinks)}</em>)
    } else if (code !== undefined) {
      nodes.push(
        <Box
          key={key}
          component="code"
          sx={{
            fontFamily: 'monospace',
            fontSize: '0.9em',
            px: 0.5,
            borderRadius: 0.5,
            background: (theme) => theme.customColors.lightChipBg,
          }}>
          {code}
        </Box>,
      )
    } else if (linkText !== undefined && href !== undefined) {
      if (!allowLinks || !isSafeHref(href)) {
        nodes.push(...renderInline(linkText, key, allowLinks))
      } else if (isInternalPath(href)) {
        nodes.push(
          <Link key={key} href={href} prefetch={false} style={linkStyle}>
            {renderInline(linkText, key, allowLinks)}
          </Link>,
        )
      } else {
        nodes.push(
          <a
            key={key}
            href={href}
            target="_blank"
            rel="noopener noreferrer nofollow"
            style={linkStyle}>
            {renderInline(linkText, key, allowLinks)}
          </a>,
        )
      }
    }
    last = pattern.lastIndex
  }

  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

const linkStyle = { color: '#0E7490', textDecoration: 'underline' }

interface Props {
  content: string
  // HTML level for the content's top headings (#, ## and ###). On a tool
  // page the text sits under an "About …" <h2>, so it starts at <h3>; on a
  // listing page the guide is its own section and starts at <h2>.
  topHeading?: 2 | 3
  // false renders [text](url) as plain text. Used for submitter-written tool
  // descriptions, so listings can't be used to place outbound links.
  allowLinks?: boolean
}

export default function Markdown({
  content,
  topHeading = 3,
  allowLinks = true,
}: Props) {
  const blocks = parseMarkdownBlocks(content)

  return (
    <Box>
      {blocks.map((block, i) => {
        const key = `b${i}`

        if (block.type === 'heading') {
          const isTop = block.level <= 3
          const component = `h${isTop ? topHeading : topHeading + 1}` as
            | 'h2'
            | 'h3'
            | 'h4'
          return (
            <Typography
              key={key}
              component={component}
              variant={isTop ? (topHeading === 2 ? 'h5' : 'h6') : 'subtitle1'}
              sx={{
                fontWeight: 700,
                color: (theme) => theme.customColors.lightText,
                mt: 3,
                mb: 1.5,
              }}>
              {renderInline(block.text, key, allowLinks)}
            </Typography>
          )
        }

        if (block.type === 'rule') {
          return (
            <Box
              key={key}
              component="hr"
              sx={{
                border: 0,
                borderTop: (theme) =>
                  `1px solid ${theme.customColors.lightBorderSubtle}`,
                my: 3,
              }}
            />
          )
        }

        if (block.type === 'list') {
          return (
            <Box
              key={key}
              component={block.ordered ? 'ol' : 'ul'}
              sx={{ pl: 3, mt: 0, mb: 2 }}>
              {block.items.map((item, j) => (
                <Typography
                  key={`${key}-${j}`}
                  component="li"
                  variant="body1"
                  sx={{
                    color: (theme) => theme.customColors.lightTextSecondary,
                    lineHeight: 1.8,
                    mb: 1,
                  }}>
                  {renderInline(item, `${key}-${j}`, allowLinks)}
                </Typography>
              ))}
            </Box>
          )
        }

        return (
          <Typography
            key={key}
            variant="body1"
            sx={{
              color: (theme) => theme.customColors.lightTextSecondary,
              lineHeight: 1.9,
              mb: 2,
            }}>
            {block.lines.map((line, j) => (
              <span key={`${key}-${j}`}>
                {j > 0 && <br />}
                {renderInline(line, `${key}-${j}`, allowLinks)}
              </span>
            ))}
          </Typography>
        )
      })}
    </Box>
  )
}
