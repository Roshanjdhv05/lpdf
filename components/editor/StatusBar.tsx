'use client'
import { useEffect, useState } from 'react'
import type { Editor } from '@tiptap/react'
import { useEditorStore } from '@/store/editorStore'

interface Props {
  editor: Editor | null
  zoom: number
  onZoomChange: (z: number) => void
}

export default function StatusBar({ editor, zoom, onZoomChange }: Props) {
  const { isSaving, isDirty, lastSaved } = useEditorStore()
  const [wordCount, setWordCount] = useState(0)
  const [charCount, setCharCount] = useState(0)
  const [pageCount, setPageCount] = useState(1)

  useEffect(() => {
    if (!editor) return
    const update = () => {
      const text = typeof editor.getText === 'function' ? editor.getText() : ''
      const words = text ? text.trim().split(/\s+/).filter(Boolean).length : 0
      const chars = text ? text.length : 0
      setWordCount(words)
      setCharCount(chars)
      // rough page estimate: ~600 words per A4 page
      setPageCount(Math.max(1, Math.ceil(words / 500)))
    }
    if (typeof editor.on === 'function') {
      editor.on('update', update)
    }
    update()
    return () => {
      if (typeof editor.off === 'function') {
        editor.off('update', update)
      }
    }
  }, [editor])

  const saveLabel = isSaving ? 'Saving…' : isDirty ? '● Unsaved' : '✓ Saved'
  const saveColor = isSaving ? '#888' : isDirty ? '#e74c3c' : '#27ae60'

  return (
    <div style={{
      height: 24, background: '#2b579a', color: 'rgba(255,255,255,0.85)',
      display: 'flex', alignItems: 'center', padding: '0 12px',
      fontSize: 11, flexShrink: 0, gap: 0, userSelect: 'none',
      overflowX: 'auto',
      borderTop: '1px solid #1a3f7a',
    }}>
      {/* Left: doc info */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
        <span>Page 1 of {pageCount}</span>
        <Divider />
        <span>{wordCount.toLocaleString()} words</span>
        <Divider />
        <span>{charCount.toLocaleString()} characters</span>
        <Divider />
        <span>English (United States)</span>
        <Divider />
        <span style={{ color: saveColor, fontWeight: 500 }}>{saveLabel}</span>
      </div>

      {/* Right: view controls + zoom */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {/* View mode buttons */}
        <ViewBtn title="Print Layout" active>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="2" width="16" height="20" rx="1"/></svg>
        </ViewBtn>
        <ViewBtn title="Read Mode">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>
        </ViewBtn>
        <ViewBtn title="Focus Mode">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
        </ViewBtn>

        <Divider />

        {/* Zoom controls */}
        <button onClick={() => onZoomChange(Math.max(50, zoom - 10))} style={zoomBtnStyle} title="Zoom Out">−</button>
        <input
          type="range" min={50} max={200} step={10} value={zoom}
          onChange={e => onZoomChange(Number(e.target.value))}
          style={{ width: 72, accentColor: '#fff', cursor: 'pointer' }}
        />
        <button onClick={() => onZoomChange(Math.min(200, zoom + 10))} style={zoomBtnStyle} title="Zoom In">+</button>
        <span style={{ minWidth: 36, textAlign: 'center', fontSize: 11 }}>{zoom}%</span>
      </div>
    </div>
  )
}

function Divider() {
  return <span style={{ opacity: 0.3 }}>|</span>
}

function ViewBtn({ children, title, active }: { children: React.ReactNode; title: string; active?: boolean }) {
  return (
    <button title={title} style={{
      background: active ? 'rgba(255,255,255,0.2)' : 'none',
      border: 'none', color: '#fff', cursor: 'pointer',
      padding: '2px 4px', borderRadius: 2, display: 'flex', alignItems: 'center',
    }}>
      {children}
    </button>
  )
}

const zoomBtnStyle: React.CSSProperties = {
  background: 'none', border: 'none', color: '#fff',
  cursor: 'pointer', fontSize: 14, padding: '0 4px',
  lineHeight: 1, borderRadius: 2,
}
