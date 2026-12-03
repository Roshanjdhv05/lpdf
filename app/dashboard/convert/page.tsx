'use client'
import { useState, useCallback, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { convertPdfToLiveHtml } from '@/lib/pdf/convertPdf'
import * as pdfjsLib from 'pdfjs-dist'
import toast from 'react-hot-toast'

// Use CDN worker on client side so Next.js doesn't try to bundle worker
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`
}

type Stage = 'idle' | 'reading' | 'converting' | 'saving' | 'done'

export default function ConvertPdfPage() {
  const router = useRouter()
  const supabase = createClient()
  const inputRef = useRef<HTMLInputElement>(null)

  const [dragging, setDragging] = useState(false)
  const [stage, setStage] = useState<Stage>('idle')
  const [progress, setProgress] = useState({ current: 0, total: 0 })
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')

  async function processFile(file: File) {
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please select a valid .pdf file.')
      return
    }

    setError('')
    setFileName(file.name)

    try {
      // 1. Extract pages via pdfjs-dist
      setStage('converting')
      const result = await convertPdfToLiveHtml(file, (current, total) => {
        setProgress({ current, total })
      })

      // 2. Save the new document to Supabase
      setStage('saving')
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('display_name')
        .eq('id', user.id)
        .single()

      const { data: doc, error: insertErr } = await supabase
        .from('documents')
        .insert({
          user_id: user.id,
          title: result.title,
          content: result.html,
          author: profile?.display_name || user.email?.split('@')[0] || 'Author',
          category: 'Converted PDF',
          description: `Converted from ${file.name}`,
          published: true,
        })
        .select()
        .single()

      if (insertErr || !doc) {
        throw new Error(insertErr?.message || 'Failed to save document')
      }

      setStage('done')
      toast.success(`"${result.title}" converted — ${result.pageCount} page${result.pageCount !== 1 ? 's' : ''}!`)
      router.push(`/dashboard/${doc.id}`)
    } catch (err: any) {
      setError(err?.message || 'Conversion failed. Please try another PDF.')
      setStage('idle')
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) processFile(file)
    e.target.value = ''
  }

  const busy = stage !== 'idle' && stage !== 'done'

  const stageLabel: Record<Stage, string> = {
    idle: '',
    reading: 'Reading PDF…',
    converting: progress.total > 0
      ? `Converting page ${progress.current} of ${progress.total}…`
      : 'Converting PDF…',
    saving: 'Saving to LivePDF…',
    done: 'Done! Redirecting…',
  }

  const pct = progress.total > 0 ? Math.round((progress.current / progress.total) * 100) : 0

  return (
    <div style={{ minHeight: '100vh', background: '#FAF9FF', padding: '40px 32px' }}>

      {/* Page header */}
      <div style={{ maxWidth: 680, margin: '0 auto 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 8 }}>
          <div style={{
            width: 44, height: 44, borderRadius: 12,
            background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 16px rgba(26,115,232,0.35)', flexShrink: 0,
          }}>
            {/* Upload + lightning bolt icon */}
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <polyline points="16,6 12,2 8,6" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <line x1="12" y1="2" x2="12" y2="15" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="17" cy="17" r="5" fill="#fff" fillOpacity="0.15"/>
              <path d="M17 14.5v2.5l1.5 1" stroke="white" strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </div>
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 700, color: '#1a1a2e', margin: 0 }}>
              Convert PDF to LivePDF
            </h1>
            <p style={{ fontSize: 13, color: '#5f6b7a', margin: '2px 0 0' }}>
              Preserves 100% of your original layout, fonts, graphics and formatting — then adds Live sync, annotations, and sharing.
            </p>
          </div>
        </div>
      </div>

      {/* How it works */}
      <div style={{ maxWidth: 680, margin: '0 auto 28px' }}>
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14,
        }}>
          {[
            { icon: '📄', title: 'Upload PDF', desc: 'Drop any .pdf — we render every page at high resolution.' },
            { icon: '🔄', title: 'Auto Convert', desc: 'Fonts, images, tables and layout are faithfully preserved.' },
            { icon: '⚡', title: 'Go Live', desc: 'Share a live link. Recipients always see your latest version.' },
          ].map(step => (
            <div key={step.title} style={{
              background: '#fff', borderRadius: 14, padding: '18px 16px',
              border: '1.5px solid #e8edf5',
              boxShadow: '0 2px 8px rgba(26,115,232,0.05)',
            }}>
              <div style={{ fontSize: 24, marginBottom: 8 }}>{step.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#1a1a2e', marginBottom: 4 }}>{step.title}</div>
              <div style={{ fontSize: 12, color: '#8a95a3', lineHeight: 1.5 }}>{step.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Drop zone */}
      <div style={{ maxWidth: 680, margin: '0 auto' }}>
        <div
          onDrop={handleDrop}
          onDragOver={e => { e.preventDefault(); if (!busy) setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onClick={() => { if (!busy) inputRef.current?.click() }}
          style={{
            background: busy ? '#f8faff' : dragging ? '#EDE9FE' : '#fff',
            border: `2.5px dashed ${dragging ? '#6D28D9' : busy ? '#c0d4f5' : '#c8d8f5'}`,
            borderRadius: 20,
            padding: '56px 32px',
            textAlign: 'center',
            cursor: busy ? 'not-allowed' : 'pointer',
            transition: 'all 0.2s',
            boxShadow: dragging ? '0 0 0 4px rgba(26,115,232,0.1)' : '0 2px 12px rgba(26,115,232,0.06)',
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,application/pdf"
            style={{ display: 'none' }}
            onChange={handleFileInput}
          />

          {!busy ? (
            <>
              {/* PDF icon */}
              <div style={{
                width: 72, height: 72, borderRadius: 20, margin: '0 auto 20px',
                background: 'linear-gradient(135deg, #fee2e2 0%, #fca5a5 100%)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="#ef4444" fillOpacity="0.8"/>
                  <polyline points="14,2 14,8 20,8" fill="none" stroke="#b91c1c" strokeWidth="1.5"/>
                  <line x1="8" y1="13" x2="16" y2="13" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                  <line x1="8" y1="17" x2="12" y2="17" stroke="white" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
              </div>
              <div style={{ fontSize: 16, fontWeight: 600, color: '#1a1a2e', marginBottom: 8 }}>
                Drop your PDF here
              </div>
              <div style={{ fontSize: 13, color: '#8a95a3', marginBottom: 20 }}>
                or click to browse files
              </div>
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: '#6D28D9', color: '#fff',
                borderRadius: 50, padding: '11px 24px',
                fontSize: 14, fontWeight: 600,
                boxShadow: '0 2px 10px rgba(26,115,232,0.35)',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>
                  <polyline points="16,6 12,2 8,6"/>
                  <line x1="12" y1="2" x2="12" y2="15"/>
                </svg>
                Select PDF file
              </div>
              <div style={{ marginTop: 16, fontSize: 11, color: '#b0bac8' }}>
                Supports standard PDF files · Processed locally in your browser
              </div>
            </>
          ) : (
            /* Converting state */
            <div style={{ padding: '12px 0' }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#1a1a2e', marginBottom: 6 }}>
                {fileName}
              </div>
              <div style={{ fontSize: 13, color: '#5f6b7a', marginBottom: 24 }}>
                {stageLabel[stage]}
              </div>

              {/* Progress bar */}
              <div style={{
                width: '100%', maxWidth: 380, margin: '0 auto',
                height: 8, background: '#e8edf5', borderRadius: 999, overflow: 'hidden',
              }}>
                <div style={{
                  height: '100%',
                  width: (stage as string) === 'saving' || (stage as string) === 'done' ? '100%' : `${pct}%`,
                  background: 'linear-gradient(90deg, #6D28D9, #4fa3f7)',
                  borderRadius: 999,
                  transition: 'width 0.3s ease',
                }} />
              </div>

              {progress.total > 0 && stage === 'converting' && (
                <div style={{ marginTop: 10, fontSize: 12, color: '#8a95a3' }}>
                  {pct}% — {progress.total} page{progress.total !== 1 ? 's' : ''} total
                </div>
              )}

              {/* Spinner dots */}
              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 6 }}>
                {[0, 1, 2].map(i => (
                  <div key={i} style={{
                    width: 8, height: 8, borderRadius: '50%', background: '#6D28D9',
                    animation: `pulse-dot 1.2s ease-in-out ${i * 0.2}s infinite`,
                    opacity: 0.7,
                  }} />
                ))}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div style={{
            marginTop: 16, padding: '12px 18px', borderRadius: 10,
            background: '#fef2f2', border: '1.5px solid #fca5a5',
            color: '#b91c1c', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {error}
          </div>
        )}

        {/* Feature pills */}
        <div style={{
          marginTop: 28, display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center',
        }}>
          {['🔒 Private by default', '🔗 Live shareable link', '🖊 Annotate & highlight', '📥 Re-export as .lpdf', '🔄 Real-time sync'].map(tag => (
            <div key={tag} style={{
              background: '#fff', border: '1.5px solid #e8edf5',
              borderRadius: 50, padding: '6px 14px',
              fontSize: 12, color: '#5f6b7a',
              boxShadow: '0 1px 4px rgba(26,115,232,0.05)',
            }}>{tag}</div>
          ))}
        </div>
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { transform: scale(1); opacity: 0.7; }
          50% { transform: scale(1.4); opacity: 1; }
        }
      `}</style>
    </div>
  )
}
