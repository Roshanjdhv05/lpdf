'use client'
import { useEffect, useState, useRef } from 'react'
import { paginateLpdfHtml, type PaginatedLpdfPage } from '@/lib/lpdf/paginateHtml'

interface Doc {
  id: string
  title: string
  content: string
  version: number
  author: string | null
  category: string | null
  description: string | null
  published: boolean
  views: number
  downloads: number
  updated_at: string
}

interface Props {
  doc: Doc
  isLocal?: boolean
}

export default function LpdfViewer({ doc: initialDoc, isLocal = false }: Props) {
  const [doc, setDoc] = useState(initialDoc)
  const [syncStatus, setSyncStatus] = useState<'syncing' | 'live' | 'updated' | 'offline'>('syncing')
  // Detect if this is a PDF-converted document
  const isPdfContent = doc.content.includes('data-lpdf-source="pdf"')
  const [zoom, setZoom] = useState(100)
  const [menuOpen, setMenuOpen] = useState(false)
  const [pages, setPages] = useState<PaginatedLpdfPage[]>([])
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setZoom(Math.max(40, Math.floor(((window.innerWidth - 24) / 794) * 100)))
    }
  }, [])

  useEffect(() => {
    if (isPdfContent) return
    let cancelled = false
    paginateLpdfHtml(doc.content || '<p style="color:#9ca3af;font-style:italic">No content yet.</p>')
      .then((res) => {
        if (!cancelled) setPages(res)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [doc.content, isPdfContent])

  useEffect(() => {
    if (isLocal) { setSyncStatus('live'); return }

    const syncDoc = () => {
      fetch(`/api/doc/${doc.id}`, { cache: 'no-store' })
        .then(r => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`)
          return r.json()
        })
        .then(data => {
          setDoc(prev => {
            if (data.version > prev.version) {
              setSyncStatus('updated')
              setTimeout(() => setSyncStatus('live'), 2500)
              return { ...prev, ...data }
            }
            setSyncStatus('live')
            return prev
          })
        })
        .catch(() => setSyncStatus('offline'))
    }

    syncDoc()
    window.addEventListener('focus', syncDoc)
    const interval = setInterval(syncDoc, 10000)

    fetch(`/api/doc/${doc.id}/view`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: doc.version }),
    }).catch(() => {})

    return () => {
      window.removeEventListener('focus', syncDoc)
      clearInterval(interval)
    }
  }, [doc.id])

  // Close menu on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const appUrl = typeof window !== 'undefined' ? window.location.origin : 'https://livepdf.app'

  const syncDotColor = syncStatus === 'offline' ? '#f87171' : '#4ade80'
  const syncLabelColor = syncStatus === 'offline' ? '#f87171' : '#8ecf8e'
  const syncLabel = syncStatus === 'syncing' ? 'Syncing…' : syncStatus === 'updated' ? 'Updated' : syncStatus === 'offline' ? 'Offline' : 'LIVE'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden', background: '#525659' }}>

      {/* ── TOOLBAR (Edge PDF style) ── */}
      <div style={{
        height: 40, flexShrink: 0,
        background: '#323639',
        display: 'flex', alignItems: 'center',
        padding: '0 8px', gap: 0,
        userSelect: 'none', position: 'relative', zIndex: 200,
      }}>

        {/* Hamburger */}
        <div ref={menuRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setMenuOpen(o => !o)}
            title="Menu"
            style={iconBtnStyle}
          >
            <svg width="18" height="18" viewBox="0 0 18 18" fill="#d4d4d4">
              <rect x="2" y="4" width="14" height="1.5" rx=".75"/>
              <rect x="2" y="8.25" width="14" height="1.5" rx=".75"/>
              <rect x="2" y="12.5" width="14" height="1.5" rx=".75"/>
            </svg>
          </button>

          {/* Dropdown menu */}
          {menuOpen && (
            <div style={{
              position: 'absolute', top: 36, left: 0,
              background: '#2c2f31', border: '1px solid #484b4d',
              borderRadius: 4, boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
              minWidth: 180, padding: '4px 0', zIndex: 999,
            }}>
              <MenuItem icon="🖨" label="Print" onClick={() => { window.print(); setMenuOpen(false) }} />
              <MenuItem icon="💾" label="Download" onClick={() => { window.location.href = `${appUrl}/api/generate/${doc.id}`; setMenuOpen(false) }} />
              <div style={{ height: 1, background: 'rgba(255,255,255,0.1)', margin: '4px 0' }}/>
              <MenuItem icon="🔗" label="Open online" onClick={() => { window.open(`${appUrl}/d/${doc.id}`, '_blank'); setMenuOpen(false) }} />
            </div>
          )}
        </div>

        {/* Filename */}
        <span style={{
          color: '#e8e8e8', fontSize: 12.5, fontWeight: 400,
          margin: '0 6px 0 4px',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          maxWidth: 260, flexShrink: 1,
          fontFamily: "'Segoe UI', system-ui, sans-serif",
        }}>
          {doc.title}.lpdf
        </span>

        <Sep />

        {/* Page counter — always 1/1 for now (single-page viewer) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          <input
            readOnly value="1"
            style={pageInputStyle}
            title="Current page"
          />
          <span style={{ color: '#b0b0b0', fontSize: 12, whiteSpace: 'nowrap', fontFamily: 'system-ui' }}>
            / 1
          </span>
        </div>

        <Sep />

        {/* Zoom */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
          <button onClick={() => setZoom(z => Math.max(25, z - 10))} title="Zoom out" style={iconBtnStyle}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="#d4d4d4">
              <path d="M6.5 1a5.5 5.5 0 1 0 3.47 9.73l3.4 3.4a.75.75 0 1 0 1.06-1.06l-3.4-3.4A5.5 5.5 0 0 0 6.5 1zm-4 5.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0zM3.75 6a.75.75 0 0 0 0 1.5h5.5a.75.75 0 0 0 0-1.5z"/>
            </svg>
          </button>
          <input
            value={`${zoom}%`}
            onChange={e => { const v = parseInt(e.target.value); if (!isNaN(v)) setZoom(Math.max(25, Math.min(500, v))) }}
            style={zoomInputStyle}
          />
          <button onClick={() => setZoom(z => Math.min(500, z + 10))} title="Zoom in" style={iconBtnStyle}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="#d4d4d4">
              <path d="M6.5 1a5.5 5.5 0 1 0 3.47 9.73l3.4 3.4a.75.75 0 1 0 1.06-1.06l-3.4-3.4A5.5 5.5 0 0 0 6.5 1zm-4 5.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0zM6.5 3.75a.75.75 0 0 1 .75.75V6h1.5a.75.75 0 0 1 0 1.5H7.25V9a.75.75 0 0 1-1.5 0V7.5H4.25a.75.75 0 0 1 0-1.5H5.75V4.5a.75.75 0 0 1 .75-.75z"/>
            </svg>
          </button>
        </div>

        <Sep />

        {/* Fit width */}
        <button onClick={() => setZoom(100)} title="Reset zoom" style={iconBtnStyle}>
          <svg width="16" height="16" viewBox="0 0 16 16" fill="#d4d4d4">
            <path d="M1 8a.75.75 0 0 1 .75-.75h1.69L2.22 6.03a.75.75 0 0 1 1.06-1.06l2 2a.75.75 0 0 1 0 1.06l-2 2a.75.75 0 0 1-1.06-1.06l1.22-1.22H1.75A.75.75 0 0 1 1 8zm13 0a.75.75 0 0 1-.75.75h-1.69l1.22 1.22a.75.75 0 0 1-1.06 1.06l-2-2a.75.75 0 0 1 0-1.06l2-2a.75.75 0 1 1 1.06 1.06L12.56 7.25h1.69A.75.75 0 0 1 14 8zM2 2.75A.75.75 0 0 1 2.75 2h10.5a.75.75 0 0 1 0 1.5H2.75A.75.75 0 0 1 2 2.75zm0 10.5a.75.75 0 0 1 .75-.75h10.5a.75.75 0 0 1 0 1.5H2.75a.75.75 0 0 1-.75-.75z"/>
          </svg>
        </button>

        {/* Sync badge */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '2px 8px', flexShrink: 0 }}>
          <div style={{
            width: 6, height: 6, borderRadius: '50%',
            background: syncDotColor,
            animation: syncStatus === 'live' ? 'lpdf-pulse 2.5s ease-in-out infinite' : 'none',
          }}/>
          <span style={{ fontSize: 11, color: syncLabelColor, fontFamily: 'system-ui' }}>{syncLabel}</span>
        </div>

        {/* Right actions */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
          {/* Find */}
          <button title="Find in document (use Ctrl+F)" style={iconBtnStyle} onClick={() => alert('Use Ctrl+F to search')}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="#d4d4d4">
              <path d="M6.5 1a5.5 5.5 0 1 0 3.47 9.73l3.4 3.4a.75.75 0 1 0 1.06-1.06l-3.4-3.4A5.5 5.5 0 0 0 6.5 1zm-4 5.5a4 4 0 1 1 8 0 4 4 0 0 1-8 0z"/>
            </svg>
          </button>

          <Sep />

          {/* Print */}
          <button title="Print" style={iconBtnStyle} onClick={() => window.print()}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="#d4d4d4">
              <path d="M3 2.5A1.5 1.5 0 0 1 4.5 1h7A1.5 1.5 0 0 1 13 2.5V4h.5A2.5 2.5 0 0 1 16 6.5v3A2.5 2.5 0 0 1 13.5 12H13v1.5A1.5 1.5 0 0 1 11.5 15h-7A1.5 1.5 0 0 1 3 13.5V12h-.5A2.5 2.5 0 0 1 0 9.5v-3A2.5 2.5 0 0 1 2.5 4H3zM4.5 2.5v1.5h7V2.5zM3 11h-.5A1 1 0 0 1 1.5 10V6.5A1 1 0 0 1 2.5 5.5h11A1 1 0 0 1 14.5 6.5V10a1 1 0 0 1-1 1H13v2.5h-7V11zm1 0v3h7v-3z"/>
            </svg>
          </button>

          {/* Download */}
          <button title="Download .lpdf" style={iconBtnStyle} onClick={() => { window.location.href = `${appUrl}/api/generate/${doc.id}` }}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="#d4d4d4">
              <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14zM7.25 7.689 4.03 4.47a.749.749 0 1 0-1.06 1.06l4.5 4.5a.749.749 0 0 0 1.06 0l4.5-4.5a.749.749 0 1 0-1.06-1.06L8.75 7.689V1.75a.75.75 0 0 0-1.5 0z"/>
            </svg>
          </button>

          {/* More */}
          <button title="More options" style={iconBtnStyle}>
            <svg width="16" height="16" viewBox="0 0 16 16" fill="#d4d4d4">
              <path d="M8 2a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM8 6.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zM8 11a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/>
            </svg>
          </button>
        </div>
      </div>

      {/* ── VIEWER ── */}
      <div style={{
        flex: 1, overflowY: 'auto', overflowX: 'auto',
        padding: '24px 0 48px',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
      }}>
        {isPdfContent ? (
          /* PDF-sourced: stacked page images with text layer, just apply zoom */
          <div
            className="lpdf-body lpdf-pdf-viewer"
            style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            dangerouslySetInnerHTML={{ __html: doc.content || '' }}
          />
        ) : (
          /* Normal LivePDF rich-text document: paginated A4 pages */
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 18,
              transform: `scale(${zoom / 100})`,
              transformOrigin: 'top center',
            }}
          >
            {(pages.length > 0
              ? pages
              : [
                  {
                    pageNumber: 1,
                    html: doc.content || '<p style="color:#9ca3af;font-style:italic">No content yet.</p>',
                    bodyHtml: doc.content || '',
                    text: '',
                    width: 794,
                    height: 1123,
                  },
                ]
            ).map((pg) => (
              <div
                key={pg.pageNumber}
                style={{
                  width: pg.width,
                  height: pg.height,
                  background: '#fff',
                  margin: '0 auto',
                  padding: '96px 96px 112px',
                  boxShadow: '0 2px 12px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,0,0,0.3)',
                  position: 'relative',
                  flexShrink: 0,
                  overflow: 'hidden',
                }}
              >
                <div
                  className="lpdf-body"
                  dangerouslySetInnerHTML={{ __html: pg.html }}
                />
                <div style={{
                  position: 'absolute', bottom: 32, left: 96, right: 96,
                  display: 'flex', justifyContent: 'center',
                  fontSize: '9pt', color: '#aaa',
                  fontFamily: "'Calibri', Arial, sans-serif",
                }}>
                  {pg.pageNumber}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{ __html: VIEWER_CSS }} />
    </div>
  )
}

const VIEWER_CSS = `
  @keyframes lpdf-pulse {
    0%,100%{opacity:1;transform:scale(1)}
    50%{opacity:.4;transform:scale(.8)}
  }
  .lpdf-body {
    font-family: 'Calibri','Segoe UI',Arial,sans-serif;
    font-size: 11pt; line-height: 1.5; color: #000;
  }
  .lpdf-body h1 { font-size:20pt;font-weight:700;color:#2f3f8c;margin:0 0 6pt;line-height:1.15;font-family:'Calibri Light','Segoe UI Light',Arial,sans-serif }
  .lpdf-body h2 { font-size:14pt;font-weight:700;color:#2f3f8c;margin:14pt 0 4pt;font-family:'Calibri Light','Segoe UI Light',Arial,sans-serif }
  .lpdf-body h3 { font-size:12pt;font-weight:700;color:#1f3864;margin:10pt 0 3pt }
  .lpdf-body h4 { font-size:11pt;font-weight:700;margin:8pt 0 2pt }
  .lpdf-body p { margin:0 0 8pt }
  .lpdf-body ul,.lpdf-body ol { margin:0 0 8pt 24pt }
  .lpdf-body li { margin-bottom:2pt }
  .lpdf-body strong { font-weight:700 }
  .lpdf-body em { font-style:italic }
  .lpdf-body u { text-decoration:underline }
  .lpdf-body s { text-decoration:line-through }
  .lpdf-body a { color:#0563c1;text-decoration:underline }
  .lpdf-body blockquote { border-left:3px solid #c7c7c7;margin:8pt 0 8pt 12pt;padding:4pt 12pt;color:#555;font-style:italic }
  .lpdf-body table { border-collapse:collapse;width:100%;margin:8pt 0;font-size:10pt }
  .lpdf-body th { background:#d6e4f0;font-weight:700;text-align:left;padding:5pt 8pt;border:1px solid #aec6d4;color:#17375e }
  .lpdf-body td { padding:4pt 8pt;border:1px solid #d0d0d0;vertical-align:top }
  .lpdf-body tr:nth-child(even) td { background:#f4f8fb }
  .lpdf-body code { font-family:'Consolas','Courier New',monospace;font-size:9.5pt;background:#f3f3f3;padding:1pt 4pt;border-radius:2px;color:#333 }
  .lpdf-body pre { background:#f8f8f8;border:1px solid #e0e0e0;padding:10pt 12pt;border-radius:3px;overflow-x:auto;margin:8pt 0;font-size:9.5pt }
  .lpdf-body pre code { background:none;padding:0 }
  .lpdf-body hr { border:none;border-top:1px solid #d0d0d0;margin:12pt 0 }
  .lpdf-body img { max-width:100%;border-radius:2px }
  .lpdf-body .lpdf-doc-pagenum { display:none }
  /* ── PDF-sourced page layout ── */
  .lpdf-pdf-pages { display:flex;flex-direction:column;align-items:center;gap:16px; }
  .lpdf-pdf-page { position:relative;flex-shrink:0;background:#fff;box-shadow:0 2px 12px rgba(0,0,0,0.5),0 0 0 1px rgba(0,0,0,0.3);overflow:hidden; }
  .lpdf-pdf-bg { display:block;width:100%;height:100%;object-fit:contain;user-select:none;-webkit-user-select:none; }
  .lpdf-pdf-text-layer { position:absolute;top:0;left:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:2; }
  .lpdf-pdf-span { position:absolute;white-space:pre-wrap;cursor:text;pointer-events:all;user-select:text;-webkit-user-select:text; }
  .lpdf-pdf-span::selection { background:rgba(26,115,232,0.3); }
  .lpdf-pdf-img { pointer-events:none;user-select:none; }
  .lpdf-pdf-rect { pointer-events:none; }
  mark.lpdf-hl { background:rgba(255,224,102,0.55);color:transparent;border-radius:2px; }
  @media print {
    body { overflow:visible }
    div[data-toolbar] { display:none!important }
  }
`

/* ── Helpers ── */
const iconBtnStyle: React.CSSProperties = {
  width: 32, height: 32,
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  background: 'none', border: 'none', borderRadius: 4,
  cursor: 'pointer', flexShrink: 0,
}

const pageInputStyle: React.CSSProperties = {
  width: 32, height: 24,
  background: '#3d4144', border: '1px solid #5a5d60',
  color: '#e8e8e8', fontSize: 12, fontFamily: 'system-ui',
  textAlign: 'center', borderRadius: 2, outline: 'none',
}

const zoomInputStyle: React.CSSProperties = {
  width: 46, height: 24,
  background: '#3d4144', border: '1px solid #5a5d60',
  color: '#e8e8e8', fontSize: 12, fontFamily: 'system-ui',
  textAlign: 'center', borderRadius: 2, outline: 'none',
}

function Sep() {
  return <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.15)', margin: '0 6px', flexShrink: 0 }} />
}

function MenuItem({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <div
      onClick={onClick}
      style={{
        padding: '8px 16px', color: '#d4d4d4', fontSize: 13,
        cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10,
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
      onMouseOver={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
      onMouseOut={e => (e.currentTarget.style.background = 'transparent')}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </div>
  )
}
