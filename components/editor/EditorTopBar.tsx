'use client'
import { useState, useRef, useEffect } from 'react'
import { useEditorStore } from '@/store/editorStore'
import { useRouter } from 'next/navigation'

interface Props {
  onSave: () => void
  onDownload: () => void
  onFindReplace: () => void
  onToggleSidebar: (panel: string) => void
  activeSidePanel: string | null
}

export default function EditorTopBar({ onSave, onDownload, onFindReplace, onToggleSidebar, activeSidePanel }: Props) {
  const { doc, isDirty, isSaving, lastSaved, updateTitle } = useEditorStore()
  const router = useRouter()
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleVal, setTitleVal] = useState('')
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (doc) setTitleVal(doc.title || 'Untitled Document')
  }, [doc?.title])

  useEffect(() => {
    if (editingTitle) titleRef.current?.select()
  }, [editingTitle])

  if (!doc) return null

  const saveStatus = isSaving
    ? 'Saving…'
    : isDirty
    ? 'Unsaved changes'
    : 'Saved less than a minute ago'

  const saveColor = isSaving ? '#888' : isDirty ? '#d32f2f' : '#188038'
  const showCheck = !isSaving && !isDirty

  function commitTitle() {
    updateTitle(titleVal || 'Untitled Document')
    setEditingTitle(false)
  }

  return (
    <div style={{
      height: 40,
      display: 'flex', alignItems: 'center',
      background: '#fff',
      borderBottom: '1px solid #e0e0e0',
      padding: '0 8px 0 12px',
      gap: 0,
      flexShrink: 0,
      overflowX: 'auto',
      userSelect: 'none',
      fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>

      {/* ── Logo ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginRight: 8, flexShrink: 0 }}>
        <img
          src="/logo.png"
          alt="LivePDF"
          style={{ width: 28, height: 28, objectFit: 'contain', borderRadius: 6 }}
        />
        <span style={{ fontSize: 14, fontWeight: 700, color: '#1a1a1a', letterSpacing: -0.2 }}>LivePDF</span>
      </div>

      {/* ── Back arrow ── */}
      <TBtn onClick={() => router.push('/dashboard')} title="Back to dashboard">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
      </TBtn>

      {/* gap */}
      <div style={{ width: 10 }} />

      {/* ── Title ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {editingTitle ? (
          <input
            ref={titleRef}
            value={titleVal}
            onChange={e => setTitleVal(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') commitTitle() }}
            style={{
              fontSize: 15, fontWeight: 600, color: '#1a1a1a',
              border: '1px solid #6D28D9', borderRadius: 3,
              padding: '1px 6px', outline: 'none', minWidth: 140, maxWidth: 260,
            }}
          />
        ) : (
          <span
            onClick={() => setEditingTitle(true)}
            style={{ fontSize: 15, fontWeight: 600, color: '#1a1a1a', cursor: 'text' }}
          >
            {doc.title || 'Untitled Document'}
          </span>
        )}
        {/* Pencil / rename */}
        <TBtn onClick={() => setEditingTitle(true)} title="Rename">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
          </svg>
        </TBtn>
      </div>

      {/* ── Save status ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginLeft: 10, flexShrink: 0 }}>
        {showCheck && (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={saveColor} strokeWidth="2.5">
            <polyline points="20,6 9,17 4,12"/>
          </svg>
        )}
        <span style={{ fontSize: 12, color: saveColor, whiteSpace: 'nowrap' }}>{saveStatus}</span>
      </div>

      {/* ── Center: search ── */}
      <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
        <button
          onClick={onFindReplace}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            background: '#f1f3f4', borderRadius: 24,
            padding: '5px 16px', border: '1px solid transparent',
            cursor: 'text', fontSize: 13, color: '#5f6368', width: 300,
          }}
          onMouseOver={e => e.currentTarget.style.borderColor = '#c0c0c0'}
          onMouseOut={e => e.currentTarget.style.borderColor = 'transparent'}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <span>Search (Ctrl + E)</span>
        </button>
      </div>

      {/* ── Right: Version History | Share | Comments | — | minimize/restore | R ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>

        {/* Version History */}
        <TBtn onClick={() => onToggleSidebar('history')} active={activeSidePanel === 'history'}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/>
          </svg>
          <span style={{ fontSize: 12 }}>Version History</span>
        </TBtn>

        {/* Share – blue pill */}
        <button onClick={() => onToggleSidebar('share')} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: '#6D28D9', border: 'none', color: '#fff',
          borderRadius: 20, padding: '5px 16px', cursor: 'pointer',
          fontSize: 13, fontWeight: 500, marginLeft: 4,
        }}
          onMouseOver={e => e.currentTarget.style.background = '#1558d6'}
          onMouseOut={e => e.currentTarget.style.background = '#6D28D9'}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
            <polyline points="16,6 12,2 8,6"/>
            <line x1="12" y1="2" x2="12" y2="15"/>
          </svg>
          Share
        </button>

        {/* Comments */}
        <TBtn onClick={() => onToggleSidebar('comments')} active={activeSidePanel === 'comments'}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span style={{ fontSize: 12 }}>Comments</span>
        </TBtn>

        <div style={{ width: 1, height: 20, background: '#e0e0e0', margin: '0 6px' }} />

        {/* Minimize / Restore icons like Word title bar */}
        <TBtn onClick={() => {}} title="Minimize ribbon">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
        </TBtn>
        <TBtn onClick={() => {}} title="Restore">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
          </svg>
        </TBtn>

        {/* Profile avatar */}
        <div style={{
          width: 30, height: 30, borderRadius: '50%', marginLeft: 6,
          background: 'linear-gradient(135deg, #6b48d1, #9b59b6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, fontWeight: 700, color: '#fff', cursor: 'pointer', flexShrink: 0,
        }}>R</div>
      </div>
    </div>
  )
}

function TBtn({ onClick, title, children, active }: {
  onClick: () => void; title?: string; children: React.ReactNode; active?: boolean
}) {
  return (
    <button onClick={onClick} title={title} style={{
      display: 'flex', alignItems: 'center', gap: 5,
      padding: '4px 8px', background: active ? '#EDE9FE' : 'none',
      border: active ? '1px solid #c5d9f8' : '1px solid transparent',
      borderRadius: 4, cursor: 'pointer',
      color: active ? '#6D28D9' : '#3c4043',
      fontSize: 12, whiteSpace: 'nowrap',
    }}
      onMouseOver={e => { if (!active) e.currentTarget.style.background = '#f1f3f4' }}
      onMouseOut={e => { if (!active) e.currentTarget.style.background = 'none' }}
    >{children}</button>
  )
}
