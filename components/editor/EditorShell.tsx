'use client'
import { useEffect, useRef, useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useEditorStore } from '@/store/editorStore'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import type { Editor } from '@tiptap/react'
import type { LPDFDocument, LPDFPage } from '@/types/lpdf'
import { paginateLpdfHtml } from '@/lib/lpdf/paginateHtml'
import EditorTopBar from './EditorTopBar'
import WordRibbon from './WordRibbon'
import TipTapEditor from './TipTapEditor'
import StatusBar from './StatusBar'
import SidePanel from './SidePanel'
import FindReplacePanel from './FindReplacePanel'

interface EditorShellProps {
  doc: {
    id: string; title: string; content: string; author: string | null;
    category: string | null; description: string | null; published: boolean;
    version: number; views: number; downloads: number;
    created_at: string; updated_at: string;
  }
}

export default function EditorShell({ doc }: EditorShellProps) {
  const { setDoc, doc: storeDoc, isDirty, markSaved, setSaving } = useEditorStore()
  const router = useRouter()
  const supabase = createClient()
  const saveTimerRef = useRef<ReturnType<typeof setTimeout>>()
  const editorRef = useRef<{ editor: Editor | null }>({ editor: null })

  const [editor, setEditor] = useState<Editor | null>(null)
  const [activeTab, setActiveTab] = useState('Home')
  const [zoom, setZoom] = useState(100)

  // Auto-fit A4 page width on mobile phones
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      const fitZoom = Math.max(40, Math.floor(((window.innerWidth - 24) / 794) * 100))
      setZoom(fitZoom)
    }
  }, [])
  const [activeSidePanel, setActiveSidePanel] = useState<string | null>(null)
  const [showFindReplace, setShowFindReplace] = useState(false)
  const [headerText, setHeaderText] = useState('')
  const [footerText, setFooterText] = useState('')

  useEffect(() => {
    setDoc(doc as any)
    return () => useEditorStore.getState().reset()
  }, [doc.id])

  // Auto-save with 2s debounce
  useEffect(() => {
    if (!isDirty || !storeDoc) return
    clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => { save() }, 2000)
    return () => clearTimeout(saveTimerRef.current)
  }, [isDirty, storeDoc?.content, storeDoc?.title])

  async function save() {
    const current = useEditorStore.getState().doc
    if (!current) return
    setSaving(true)
    const isConvertedPdf = current.category === 'Converted PDF'
    const nextPublished = isConvertedPdf ? true : current.published
    const { error } = await supabase
      .from('documents')
      .update({
        title: current.title, content: current.content,
        author: current.author, category: current.category,
        description: current.description, published: nextPublished,
        version: current.version + 1,
      })
      .eq('id', current.id)

    if (error) {
      toast.error('Failed to save')
      setSaving(false)
    } else {
      useEditorStore.setState(s => ({
        doc: s.doc ? { ...s.doc, version: s.doc.version + 1 } : null
      }))
      markSaved()
      router.refresh()
    }
  }

  async function exportAsLPDF() {
    if (!storeDoc) return
    if (isDirty) await save()
    toast.loading('Generating .lpdf…', { id: 'dl' })

    try {
      const rawContent = editor ? editor.getHTML() : storeDoc.content
      const paginated = await paginateLpdfHtml(rawContent || '<p></p>')

      const pages: LPDFPage[] = paginated.map((pg) => ({
        id: `page-${pg.pageNumber}`,
        ...(headerText ? { header: headerText } : {}),
        ...(footerText ? { footer: footerText } : {}),
        content: pg.bodyHtml,
      }))

      const doc: LPDFDocument = {
        version: '1.0',
        meta: {
          title: storeDoc.title || 'Untitled Document',
          createdAt: storeDoc.created_at || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...(storeDoc.author ? { author: storeDoc.author } : {}),
        },
        pages:
          pages.length > 0
            ? pages
            : [
                {
                  id: 'page-1',
                  ...(headerText ? { header: headerText } : {}),
                  ...(footerText ? { footer: footerText } : {}),
                  content: rawContent || '',
                },
              ],
      }

      const blob = new Blob([JSON.stringify(doc, null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      const safeTitle = (storeDoc.title || 'document').replace(/[\\/:*?"<>|]/g, '_').trim() || 'document'
      a.download = `${safeTitle}.lpdf`
      a.click()
      URL.revokeObjectURL(url)

      // Record download analytics in background (non-blocking)
      fetch(`/api/generate/${storeDoc.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headerText, footerText }),
      }).catch(() => {})

      toast.success('.lpdf downloaded!', { id: 'dl' })
    } catch {
      toast.error('Failed to generate .lpdf', { id: 'dl' })
    }
  }

  function toggleSidePanel(panel: string) {
    setActiveSidePanel(prev => prev === panel ? null : panel)
  }

  // Keyboard shortcuts
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save() }
      if ((e.ctrlKey || e.metaKey) && e.key === 'h') { e.preventDefault(); setShowFindReplace(v => !v) }
      if ((e.ctrlKey || e.metaKey) && e.key === 'f') { e.preventDefault(); setShowFindReplace(v => !v) }
      if (e.key === 'Escape') setShowFindReplace(false)

      // Block browser zoom shortcuts — let canvas handle them via zoom state
      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '-' || e.key === '=' || e.key === '0')) {
        e.preventDefault()
        if (e.key === '+' || e.key === '=') setZoom(z => Math.min(200, z + 10))
        else if (e.key === '-') setZoom(z => Math.max(50, z - 10))
        else if (e.key === '0') setZoom(100)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!storeDoc) return null

  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      height: '100vh', overflow: 'hidden',
      background: '#fff', fontFamily: "'Segoe UI', system-ui, sans-serif",
    }}>
      {/* Top app bar */}
      <EditorTopBar
        onSave={save}
        onDownload={exportAsLPDF}
        onFindReplace={() => setShowFindReplace(v => !v)}
        onToggleSidebar={toggleSidePanel}
        activeSidePanel={activeSidePanel}
      />

      {/* Ribbon */}
      <WordRibbon
        editor={editor}
        onSave={save}
        onDownload={exportAsLPDF}
        onFindReplace={() => setShowFindReplace(v => !v)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* Main workspace */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        {/* Left vertical ruler (desktop/tablet) */}
        <div
          className="hidden md:block"
          style={{
            width: 20, flexShrink: 0,
            background: '#f0f0f0', borderRight: '1px solid #c0c0c0',
            position: 'relative', overflow: 'hidden',
          }}
        >
          <VerticalRuler zoom={zoom} />
        </div>

        {/* Editor area */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <TipTapEditor
            ref={editorRef}
            zoom={zoom}
            onZoomChange={setZoom}
            onEditorReady={setEditor}
            onHeaderChange={setHeaderText}
            onFooterChange={setFooterText}
            headerText={headerText}
            footerText={footerText}
          />
        </div>

        {/* Find & Replace */}
        {showFindReplace && (
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, zIndex: 100 }}>
            <FindReplacePanel editor={editor} onClose={() => setShowFindReplace(false)} />
          </div>
        )}

        {/* Side panel */}
        {activeSidePanel && (
          <SidePanel panel={activeSidePanel} onClose={() => setActiveSidePanel(null)} />
        )}
      </div>

      {/* Status bar */}
      <StatusBar editor={editor} zoom={zoom} onZoomChange={setZoom} />
    </div>
  )
}

function VerticalRuler({ zoom }: { zoom: number }) {
  const ticks = []
  for (let i = 0; i <= 29; i++) {
    const isMajor = i % 5 === 0
    ticks.push(
      <div key={i} style={{
        position: 'absolute',
        top: `${(i / 29) * 100}%`,
        left: 0,
        width: isMajor ? 12 : 6,
        height: 1,
        background: '#888',
      }} />,
      isMajor && i > 0 ? (
        <div key={`l${i}`} style={{
          position: 'absolute',
          top: `${(i / 29) * 100}%`,
          left: 0, right: 0,
          fontSize: 7, color: '#666',
          textAlign: 'center',
          transform: 'translateY(-50%)',
          lineHeight: 1,
        }}>{i}</div>
      ) : null
    )
  }
  return <>{ticks}</>
}
