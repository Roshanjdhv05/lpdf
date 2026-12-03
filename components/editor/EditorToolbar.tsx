'use client'
import Link from 'next/link'
import { useEditorStore } from '@/store/editorStore'
import { formatRelative } from '@/lib/utils'

interface Props {
  onSave: () => void
  onDownload: () => void
}

export default function EditorToolbar({ onSave, onDownload }: Props) {
  const { doc, isDirty, isSaving, lastSaved, updateTitle } = useEditorStore()
  if (!doc) return null

  return (
    <div className="bg-slate-900 border-b border-slate-800 flex items-center gap-3 px-4 py-2.5 shrink-0">
      {/* Back */}
      <Link
        href="/dashboard"
        className="text-slate-400 hover:text-white transition-colors p-1 rounded"
        title="Back to dashboard"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 5l-7 7 7 7"/>
        </svg>
      </Link>

      <div className="w-px h-5 bg-slate-700" />

      {/* Title */}
      <input
        value={doc.title}
        onChange={e => updateTitle(e.target.value)}
        className="bg-transparent text-white font-semibold text-sm focus:outline-none border-b border-transparent focus:border-[#7C3AED] py-0.5 w-64 transition-colors"
        placeholder="Untitled Document"
      />

      {/* Save status */}
      <span className="text-xs text-slate-500">
        {isSaving
          ? '⟳ Saving…'
          : isDirty
          ? '● Unsaved'
          : lastSaved
          ? `✓ Saved ${formatRelative(lastSaved)}`
          : '✓ Saved'}
      </span>

      <div className="ml-auto flex items-center gap-2">
        {/* Version badge */}
        <span className="text-xs bg-blue-900/50 text-[#C4B5FD] border border-blue-800/50 px-2 py-0.5 rounded font-bold">
          v{doc.version}
        </span>

        {/* Live link */}
        <a
          href={`/d/${doc.id}`}
          target="_blank"
          rel="noopener"
          className="flex items-center gap-1.5 text-xs text-green-400 border border-green-800/40 bg-green-900/20 hover:bg-green-900/40 px-2.5 py-1 rounded-lg transition-colors"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span>
          Live link
        </a>

        {/* Save */}
        <button
          onClick={onSave}
          disabled={!isDirty || isSaving}
          className="text-xs bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-white px-3 py-1.5 rounded-lg transition-colors font-medium"
        >
          Save
        </button>

        {/* Download */}
        <button
          onClick={onDownload}
          className="flex items-center gap-1.5 text-xs bg-[#6D28D9] hover:bg-[#7C3AED] text-white px-3 py-1.5 rounded-lg transition-colors font-semibold"
        >
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7,10 12,15 17,10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download .lpdf
        </button>
      </div>
    </div>
  )
}
