'use client'
import { useEditorStore } from '@/store/editorStore'
import { CATEGORIES } from '@/lib/utils'

export default function EditorSidebar() {
  const { doc, updateMeta } = useEditorStore()
  if (!doc) return null

  return (
    <aside className="w-64 shrink-0 bg-slate-900 border-l border-slate-800 overflow-auto p-4">
      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Document Settings</h3>

      <div className="space-y-4">
        {/* Author */}
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Author</label>
          <input
            value={doc.author || ''}
            onChange={e => updateMeta({ author: e.target.value })}
            placeholder="Your name"
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#7C3AED] placeholder:text-slate-600"
          />
        </div>

        {/* Category */}
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Category</label>
          <select
            value={doc.category || 'Other'}
            onChange={e => updateMeta({ category: e.target.value })}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#7C3AED]"
          >
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs text-slate-400 mb-1.5">Description</label>
          <textarea
            value={doc.description || ''}
            onChange={e => updateMeta({ description: e.target.value })}
            placeholder="Short description…"
            rows={3}
            className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#7C3AED] placeholder:text-slate-600 resize-none"
          />
        </div>

        {/* Published */}
        <div className="flex items-center justify-between py-2 border-t border-slate-800">
          <div>
            <p className="text-xs font-medium text-white">Published</p>
            <p className="text-xs text-slate-500">Public live link</p>
          </div>
          <button
            onClick={() => updateMeta({ published: !doc.published })}
            className={`relative w-9 h-5 rounded-full transition-colors ${doc.published ? 'bg-[#6D28D9]' : 'bg-slate-700'}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${doc.published ? 'translate-x-4' : 'translate-x-0.5'}`} />
          </button>
        </div>

        {/* Stats */}
        <div className="border-t border-slate-800 pt-4 space-y-2">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Version</span>
            <span className="text-[#C4B5FD] font-bold">v{doc.version}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Views</span>
            <span className="text-white">{doc.views || 0}</span>
          </div>
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Downloads</span>
            <span className="text-white">{doc.downloads || 0}</span>
          </div>
        </div>

        {/* Live URL */}
        <div className="border-t border-slate-800 pt-4">
          <p className="text-xs text-slate-400 mb-2">Live URL</p>
          <div className="flex items-center gap-2 bg-slate-800 rounded-lg px-2 py-1.5">
            <span className="text-xs text-slate-300 truncate flex-1">/d/{doc.id}</span>
            <button
              onClick={() => navigator.clipboard.writeText(`${window.location.origin}/d/${doc.id}`)}
              className="text-slate-400 hover:text-white transition-colors shrink-0"
              title="Copy link"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}
