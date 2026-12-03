'use client'
import { useState, useEffect, useRef, useMemo } from 'react'
import type { Editor } from '@tiptap/react'

interface Props {
  editor: Editor | null
  onClose: () => void
}

interface MatchRange {
  from: number
  to: number
  text: string
}

function buildSearchRegex(
  query: string,
  opts: { matchCase: boolean; wholeWord: boolean; useWildcards: boolean }
): RegExp | null {
  if (!query) return null
  try {
    let pattern = opts.useWildcards
      ? query
          .replace(/[.+^${}()|[\]\\]/g, '\\$&')
          .replace(/\*/g, '.*')
          .replace(/\?/g, '.')
      : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    if (opts.wholeWord) {
      pattern = `\\b${pattern}\\b`
    }
    return new RegExp(pattern, opts.matchCase ? 'g' : 'gi')
  } catch {
    return null
  }
}

export default function FindReplacePanel({ editor, onClose }: Props) {
  const [tab, setTab] = useState<'replace' | 'headings'>('replace')
  const [find, setFind] = useState('')
  const [replace, setReplace] = useState('')
  const [matchCase, setMatchCase] = useState(false)
  const [wholeWord, setWholeWord] = useState(false)
  const [useWildcards, setUseWildcards] = useState(false)
  const [activeIdx, setActiveIdx] = useState(0)
  const findRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    findRef.current?.focus()
  }, [])

  const matches: MatchRange[] = useMemo(() => {
    if (!editor || !find) return []
    const regex = buildSearchRegex(find, { matchCase, wholeWord, useWildcards })
    if (!regex) return []
    const list: MatchRange[] = []
    editor.state.doc.descendants((node, pos) => {
      if (!node.isText || !node.text) return
      regex.lastIndex = 0
      let m: RegExpExecArray | null
      while ((m = regex.exec(node.text)) !== null) {
        if (m[0].length === 0) break
        list.push({
          from: pos + m.index,
          to: pos + m.index + m[0].length,
          text: m[0],
        })
      }
    })
    return list
  }, [editor, find, matchCase, wholeWord, useWildcards, editor?.state.doc])

  const headings = useMemo(() => {
    if (!editor) return []
    const items: { level: number; text: string; pos: number }[] = []
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === 'heading') {
        items.push({
          level: node.attrs.level || 1,
          text: node.textContent || '(Empty heading)',
          pos: pos + 1,
        })
      }
    })
    return items
  }, [editor, editor?.state.doc])

  function selectMatch(idx: number) {
    if (!editor || matches.length === 0) return
    const safeIdx = ((idx % matches.length) + matches.length) % matches.length
    setActiveIdx(safeIdx)
    const target = matches[safeIdx]
    editor.chain().focus().setTextSelection({ from: target.from, to: target.to }).scrollIntoView().run()
  }

  function replaceCurrent() {
    if (!editor || matches.length === 0) return
    const safeIdx = ((activeIdx % matches.length) + matches.length) % matches.length
    const target = matches[safeIdx]
    editor
      .chain()
      .focus()
      .insertContentAt({ from: target.from, to: target.to }, replace)
      .run()
  }

  function replaceAll() {
    if (!editor || matches.length === 0) return
    const tr = editor.state.tr
    // Replace from end to start so earlier positions remain valid
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i]
      tr.insertText(replace, m.from, m.to)
    }
    editor.view.dispatch(tr)
    setActiveIdx(0)
  }

  return (
    <div style={{
      position: 'absolute', top: 12, right: 16, zIndex: 1000,
      background: '#fff', border: '1px solid #cbd5e1',
      borderRadius: 6, boxShadow: '0 8px 28px rgba(0,0,0,0.18)',
      width: 340, fontFamily: "'Segoe UI', system-ui, sans-serif", overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '8px 12px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0',
      }}>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={() => setTab('replace')}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0',
              fontSize: 12.5, fontWeight: tab === 'replace' ? 700 : 400,
              color: tab === 'replace' ? '#6D28D9' : '#64748b',
              borderBottom: tab === 'replace' ? '2px solid #6D28D9' : '2px solid transparent',
            }}
          >Find & Replace</button>
          <button
            onClick={() => setTab('headings')}
            style={{
              background: 'none', border: 'none', cursor: 'pointer', padding: '2px 0',
              fontSize: 12.5, fontWeight: tab === 'headings' ? 700 : 400,
              color: tab === 'headings' ? '#6D28D9' : '#64748b',
              borderBottom: tab === 'headings' ? '2px solid #6D28D9' : '2px solid transparent',
            }}
          >Navigation ({headings.length})</button>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 15, color: '#64748b' }}>✕</button>
      </div>

      {tab === 'replace' ? (
        <div style={{ padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div>
            <label style={{ fontSize: 11, color: '#475569', fontWeight: 600, display: 'block', marginBottom: 3 }}>Find</label>
            <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
              <input
                ref={findRef}
                value={find}
                onChange={e => { setFind(e.target.value); setActiveIdx(0) }}
                placeholder="Search text…"
                onKeyDown={e => {
                  if (e.key === 'Escape') onClose()
                  if (e.key === 'Enter') selectMatch(e.shiftKey ? activeIdx - 1 : activeIdx + 1)
                }}
                style={{ flex: 1, height: 28, fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, padding: '0 8px' }}
              />
              <button onClick={() => selectMatch(activeIdx - 1)} disabled={matches.length === 0} title="Previous" style={navBtnStyle}>▲</button>
              <button onClick={() => selectMatch(activeIdx + 1)} disabled={matches.length === 0} title="Next" style={navBtnStyle}>▼</button>
            </div>
            {find && (
              <div style={{ fontSize: 10.5, color: matches.length ? '#6D28D9' : '#dc2626', marginTop: 3 }}>
                {matches.length ? `${(activeIdx % matches.length) + 1} of ${matches.length} matches` : 'No matches found'}
              </div>
            )}
          </div>

          <div>
            <label style={{ fontSize: 11, color: '#475569', fontWeight: 600, display: 'block', marginBottom: 3 }}>Replace with</label>
            <input
              value={replace}
              onChange={e => setReplace(e.target.value)}
              placeholder="Replacement text…"
              style={{ width: '100%', height: 28, fontSize: 12, border: '1px solid #cbd5e1', borderRadius: 4, padding: '0 8px', boxSizing: 'border-box' }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: 11, color: '#475569' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
              <input type="checkbox" checked={matchCase} onChange={e => setMatchCase(e.target.checked)} /> Match case
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
              <input type="checkbox" checked={wholeWord} onChange={e => setWholeWord(e.target.checked)} /> Whole words
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
              <input type="checkbox" checked={useWildcards} onChange={e => setUseWildcards(e.target.checked)} /> Wildcards (*, ?)
            </label>
          </div>

          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <button onClick={replaceCurrent} disabled={matches.length === 0} style={secActionBtn(matches.length > 0)}>Replace</button>
            <button onClick={replaceAll} disabled={matches.length === 0} style={priActionBtn(matches.length > 0)}>Replace All</button>
          </div>
        </div>
      ) : (
        <div style={{ padding: 10, maxHeight: 280, overflowY: 'auto' }}>
          {headings.length === 0 ? (
            <div style={{ padding: 16, textAlign: 'center', fontSize: 12, color: '#94a3b8' }}>
              No headings in this document yet.
            </div>
          ) : (
            headings.map((h, i) => (
              <div
                key={`${h.pos}-${i}`}
                onClick={() => editor?.chain().focus().setTextSelection(h.pos).scrollIntoView().run()}
                style={{
                  padding: '5px 8px',
                  paddingLeft: `${(h.level - 1) * 12 + 8}px`,
                  fontSize: 12,
                  color: '#1e293b',
                  cursor: 'pointer',
                  borderRadius: 4,
                  fontWeight: h.level === 1 ? 600 : 400,
                }}
                onMouseOver={e => (e.currentTarget.style.background = '#eef4ff')}
                onMouseOut={e => (e.currentTarget.style.background = 'transparent')}
              >
                {h.text}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}

const navBtnStyle: React.CSSProperties = {
  width: 26, height: 28, border: '1px solid #cbd5e1', borderRadius: 4,
  background: '#f8fafc', cursor: 'pointer', fontSize: 10, color: '#334155',
}

const priActionBtn = (enabled: boolean): React.CSSProperties => ({
  flex: 1, height: 28, fontSize: 12, fontWeight: 600,
  background: '#6D28D9', color: '#fff', border: 'none', borderRadius: 4,
  cursor: enabled ? 'pointer' : 'not-allowed', opacity: enabled ? 1 : 0.5,
})

const secActionBtn = (enabled: boolean): React.CSSProperties => ({
  flex: 1, height: 28, fontSize: 12,
  background: '#f8fafc', color: '#334155', border: '1px solid #cbd5e1', borderRadius: 4,
  cursor: enabled ? 'pointer' : 'not-allowed', opacity: enabled ? 1 : 0.5,
})
