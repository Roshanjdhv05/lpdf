'use client'
import { useState, useCallback } from 'react'
import LpdfViewer from '@/components/viewer/LpdfViewer'

export default function OpenPage() {
  const [doc, setDoc] = useState<null | {
    id: string; title: string; content: string;
    version: number; author: string; category: string;
    updated_at: string; views: number; downloads: number;
    published: boolean; description: string;
  }>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  function readFile(file: File) {
    if (!file.name.endsWith('.lpdf') && !file.name.endsWith('.lpdf.html') && !file.name.endsWith('.html')) {
      setError('Please open a .lpdf or .lpdf.html file')
      return
    }
    const reader = new FileReader()
    reader.onload = (e) => {
      const html = e.target?.result as string
      // Parse meta tags from the lpdf HTML
      const parser = new DOMParser()
      const parsed = parser.parseFromString(html, 'text/html')
      const id = parsed.querySelector('meta[name="lpdf:id"]')?.getAttribute('content') || 'local'
      const version = parseInt(parsed.querySelector('meta[name="lpdf:version"]')?.getAttribute('content') || '1')
      const title = parsed.querySelector('title')?.textContent?.replace(' — LivePDF', '') || file.name
      // For converted PDFs, the content container might be #lpdf-body or .lpdf-pdf-pages
      const pdfPagesEl = parsed.querySelector('.lpdf-pdf-pages')
      const bodyEl = parsed.querySelector('#lpdf-body') || parsed.querySelector('.doc-body')
      const content = pdfPagesEl ? pdfPagesEl.outerHTML : (bodyEl?.innerHTML || html)

      setDoc({
        id,
        title,
        content,
        version,
        author: null as any,
        category: 'Other',
        description: null as any,
        published: true,
        views: 0,
        downloads: 0,
        updated_at: new Date().toISOString(),
      })
      setError('')
    }
    reader.readAsText(file)
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) readFile(file)
  }, [])

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) readFile(file)
  }

  if (doc) return <LpdfViewer doc={doc} isLocal />

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center px-4">
      <div className="mb-8 text-center">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] flex items-center justify-center mx-auto mb-4">
          <svg width="28" height="28" viewBox="0 0 18 18" fill="none">
            <rect x="2" y="2" width="9" height="1.4" rx="0.7" fill="white"/>
            <rect x="2" y="5.5" width="14" height="1.4" rx="0.7" fill="white"/>
            <rect x="2" y="9" width="11" height="1.4" rx="0.7" fill="white"/>
            <path d="M13 11 A4 4 0 1 1 9 7" stroke="white" strokeWidth="1.4" fill="none" strokeLinecap="round"/>
            <path d="M9 5 L9 8 L12 6.5" fill="white"/>
          </svg>
        </div>
        <h1 className="text-2xl font-bold text-white mb-1">Open a LivePDF file</h1>
        <p className="text-slate-400 text-sm">Drop a <code className="bg-slate-800 px-1.5 py-0.5 rounded text-[#C4B5FD]">.lpdf</code> or <code className="bg-slate-800 px-1.5 py-0.5 rounded text-[#C4B5FD]">.lpdf.html</code> file to view it</p>
      </div>

      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        className={`w-full max-w-md border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer
          ${dragging
            ? 'border-[#7C3AED] bg-blue-900/20'
            : 'border-slate-700 hover:border-slate-500 bg-slate-900/50'
          }`}
        onClick={() => document.getElementById('file-input')?.click()}
      >
        <div className="text-4xl mb-3">📂</div>
        <p className="text-white font-medium mb-1">Drop file here</p>
        <p className="text-slate-400 text-sm">or click to browse</p>
        <input
          id="file-input"
          type="file"
          className="hidden"
          onChange={handleFileInput}
        />
      </div>

      {error && (
        <p className="mt-4 text-red-400 text-sm bg-red-900/20 border border-red-800/40 px-4 py-2 rounded-lg">
          {error}
        </p>
      )}

      <p className="mt-8 text-slate-500 text-xs text-center">
        Don't have a .lpdf file? <a href="/signup" className="text-[#8B5CF6] hover:underline">Create one for free →</a>
      </p>
    </div>
  )
}
