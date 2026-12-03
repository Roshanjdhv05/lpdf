'use client'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { formatRelative } from '@/lib/utils'

interface DocCardProps {
  doc: {
    id: string
    title: string
    content?: string | null
    category: string | null
    version: number
    views: number
    downloads: number
    published: boolean
    updated_at: string
    description?: string | null
  }
}

function getPreviewHtml(rawHtml?: string | null): string {
  if (!rawHtml) return ''
  let html = rawHtml

  // If it's a PDF-converted document, render the first page's exact positioned layout
  if (html.includes('data-lpdf-source="pdf"') || html.includes('lpdf-pdf-pages')) {
    if (typeof window !== 'undefined') {
      try {
        const parser = new DOMParser()
        const parsed = parser.parseFromString(html, 'text/html')
        const firstPage = parsed.querySelector('.lpdf-pdf-page')
        if (firstPage) {
          return firstPage.outerHTML
        }
      } catch {}
    }
  }

  return html
    .replace(/\s*x?Click to edit text/gi, '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
}

// Render the document's 1st page as the cover preview
function DocCover({ content }: { content?: string | null }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0.28)
  const [previewHtml, setPreviewHtml] = useState('')

  useEffect(() => {
    setPreviewHtml(getPreviewHtml(content))
  }, [content])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const updateScale = () => {
      const w = el.clientWidth
      if (w > 0) {
        // Leave 12px horizontal padding on each side around the A4 page
        setScale(Math.max(0.18, (w - 24) / 794))
      }
    }
    updateScale()
    const ro = new ResizeObserver(updateScale)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const isEmpty = !previewHtml || previewHtml === '<p></p>' || previewHtml.replace(/<[^>]*>/g, '').trim() === ''

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        aspectRatio: '4/3',
        background: '#eef2f7',
        borderRadius: '12px 12px 0 0',
        position: 'relative',
        overflow: 'hidden',
        borderBottom: '1px solid #e8edf5',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      {/* Scaled A4 1st Page */}
      <div
        style={{
          position: 'absolute',
          top: 12,
          left: '50%',
          width: 794,
          height: 1123,
          background: '#fff',
          boxShadow: '0 2px 10px rgba(15, 23, 42, 0.12)',
          borderRadius: 2,
          transform: `translateX(-50%) scale(${scale})`,
          transformOrigin: 'top center',
          padding: '56px 96px 48px',
          overflow: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        {isEmpty ? (
          <div style={{ paddingTop: 24 }}>
            <div style={{ height: 22, width: '48%', background: '#f1f5f9', borderRadius: 4, marginBottom: 20 }} />
            <div style={{ height: 12, width: '92%', background: '#f8fafc', borderRadius: 4, marginBottom: 12 }} />
            <div style={{ height: 12, width: '85%', background: '#f8fafc', borderRadius: 4, marginBottom: 12 }} />
            <div style={{ height: 12, width: '74%', background: '#f8fafc', borderRadius: 4 }} />
          </div>
        ) : (
          <div
            className="doc-cover-prose"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        )}
      </div>

      {/* Subtle bottom fade so the cut-off page looks clean */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 22,
          background: 'linear-gradient(to bottom, rgba(238,242,247,0), rgba(238,242,247,0.85))',
          pointerEvents: 'none',
        }}
      />

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .doc-cover-prose {
          font-family: Calibri, 'Segoe UI', Arial, sans-serif;
          font-size: 11pt;
          line-height: 1.6;
          color: #1f1f1f;
        }
        .doc-cover-prose p { margin: 0 0 8pt; }
        .doc-cover-prose h1 { font-size: 20pt; font-weight: 700; color: #1f3864; margin: 12pt 0 6pt; border-bottom: 1px solid #c8dff8; padding-bottom: 4pt; }
        .doc-cover-prose h2 { font-size: 16pt; font-weight: 700; color: #2b579a; margin: 10pt 0 4pt; }
        .doc-cover-prose h3 { font-size: 13pt; font-weight: 700; color: #374151; margin: 8pt 0 3pt; }
        .doc-cover-prose h4 { font-size: 11pt; font-weight: 700; color: #374151; margin: 6pt 0 3pt; }
        .doc-cover-prose ul, .doc-cover-prose ol { margin: 4pt 0 4pt 24pt; padding: 0; }
        .doc-cover-prose li { margin-bottom: 2pt; }
        .doc-cover-prose ul li { list-style-type: disc; }
        .doc-cover-prose ol li { list-style-type: decimal; }
        .doc-cover-prose blockquote { border-left: 3px solid #2b579a; padding-left: 12pt; margin: 8pt 0; color: #555; font-style: italic; }
        .doc-cover-prose table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
        .doc-cover-prose th, .doc-cover-prose td { border: 1px solid #c8c8c8; padding: 6px 8px; font-size: 10pt; }
        .doc-cover-prose th { background: #f0f4f9; font-weight: 600; color: #1f3864; }
        .doc-cover-prose img { max-width: 100%; border-radius: 2px; }
      `,
        }}
      />
    </div>
  )
}

export default function DocCard({ doc }: DocCardProps) {
  const isConverted = doc.category === 'Converted PDF'

  return (
    <div style={{
      background: '#fff',
      borderRadius: 14,
      border: isConverted ? '1.5px solid #fca5a5' : '1.5px solid #e8edf5',
      overflow: 'hidden',
      boxShadow: '0 2px 12px rgba(26,115,232,0.06)',
      transition: 'all 0.2s',
      position: 'relative',
    }}
      onMouseOver={e => {
        const el = e.currentTarget as HTMLDivElement
        el.style.boxShadow = '0 8px 32px rgba(26,115,232,0.14)'
        el.style.transform = 'translateY(-2px)'
        el.style.borderColor = isConverted ? '#ef4444' : '#c0d4f5'
      }}
      onMouseOut={e => {
        const el = e.currentTarget as HTMLDivElement
        el.style.boxShadow = '0 2px 12px rgba(26,115,232,0.06)'
        el.style.transform = 'none'
        el.style.borderColor = isConverted ? '#fca5a5' : '#e8edf5'
      }}
    >
      {/* Top right quick actions */}
      <div style={{
        position: 'absolute', top: 8, right: 8, zIndex: 10,
        display: 'flex', alignItems: 'center', gap: 6,
      }}>
        {/* Quick download button */}
        <a
          href={`/api/generate/${doc.id}`}
          download
          title="Download .lpdf"
          style={{
            width: 28, height: 28, borderRadius: '50%',
            background: 'rgba(0,0,0,0.45)', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(4px)', textDecoration: 'none', color: '#fff',
            transition: 'background 0.15s',
          }}
          onClick={e => e.stopPropagation()}
          onMouseOver={e => (e.currentTarget.style.background = 'rgba(26,115,232,0.9)')}
          onMouseOut={e => (e.currentTarget.style.background = 'rgba(0,0,0,0.45)')}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
        </a>

        {/* View live public link button */}
        <a
          href={`/d/${doc.id}`}
          target="_blank"
          rel="noopener noreferrer"
          title="Open live link"
          style={{
            width: 28, height: 28, borderRadius: '50%',
            background: 'rgba(0,0,0,0.45)', border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(4px)', textDecoration: 'none', color: '#fff',
            transition: 'background 0.15s',
          }}
          onClick={e => e.stopPropagation()}
          onMouseOver={e => (e.currentTarget.style.background = 'rgba(26,115,232,0.9)')}
          onMouseOut={e => (e.currentTarget.style.background = 'rgba(0,0,0,0.45)')}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
        </a>
      </div>

      {/* Top left badge if converted */}
      {isConverted && (
        <div style={{
          position: 'absolute', top: 10, left: 10, zIndex: 10,
          background: 'rgba(220, 38, 38, 0.9)', color: '#fff',
          fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 6,
          boxShadow: '0 2px 6px rgba(0,0,0,0.25)', letterSpacing: '0.04em',
        }}>
          LIVE PDF
        </div>
      )}

      <Link href={`/dashboard/${doc.id}`} style={{ textDecoration: 'none', display: 'block' }}>
        {/* Cover image (1st page preview) */}
        <DocCover content={doc.content} />

        {/* Card footer */}
        <div style={{ padding: '12px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            {/* Doc icon */}
            <div style={{
              width: 22, height: 22, borderRadius: 5,
              background: isConverted ? 'linear-gradient(135deg, #ef4444, #991b1b)' : 'linear-gradient(135deg, #6D28D9, #4C1D95)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0,
            }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none">
                <rect x="2" y="3" width="10" height="1.5" rx="0.75" fill="white"/>
                <rect x="2" y="6.5" width="14" height="1.5" rx="0.75" fill="white"/>
                <rect x="2" y="10" width="11" height="1.5" rx="0.75" fill="white"/>
              </svg>
            </div>
            <span style={{ fontSize: 13, fontWeight: 600, color: '#1a1a2e', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {doc.title || 'Untitled Document'}{isConverted ? '.lpdf' : '.pdf'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{
              fontSize: 11,
              color: isConverted ? '#dc2626' : '#8a95a3',
              fontWeight: isConverted ? 600 : 400,
            }}>
              {isConverted ? 'Converted' : 'A4'}
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#8a95a3" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
              <span style={{ fontSize: 11, color: '#8a95a3' }}>{formatRelative(doc.updated_at)}</span>
            </div>
          </div>
        </div>
      </Link>
    </div>
  )
}
