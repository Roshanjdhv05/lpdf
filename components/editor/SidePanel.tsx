'use client'
import { useEditorStore } from '@/store/editorStore'

interface Props {
  panel: string
  onClose: () => void
}

export default function SidePanel({ panel, onClose }: Props) {
  const { doc, updateMeta } = useEditorStore()
  if (!doc) return null

  return (
    <div style={{
      width: 280, flexShrink: 0, background: '#fff',
      borderLeft: '1px solid #d0d0d0',
      display: 'flex', flexDirection: 'column',
      height: '100%', overflow: 'hidden',
    }}>
      {/* Panel header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        padding: '10px 14px', borderBottom: '1px solid #e0e0e0',
        background: '#f8f8f8',
      }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: '#1f1f1f' }}>
          {panel === 'properties' && 'Document Properties'}
          {panel === 'share' && 'Share Document'}
          {panel === 'history' && 'Version History'}
          {panel === 'comments' && 'Comments'}
        </span>
        <button onClick={onClose} style={{
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: 16, color: '#666', padding: 2,
        }}>✕</button>
      </div>

      {/* Panel content */}
      <div style={{ flex: 1, overflow: 'auto', padding: 14 }}>

        {panel === 'properties' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Field label="Author">
              <input defaultValue={doc.author || ''} onBlur={e => updateMeta({ author: e.target.value })}
                style={inputStyle} placeholder="Author name" />
            </Field>
            <Field label="Category">
              <input defaultValue={doc.category || ''} onBlur={e => updateMeta({ category: e.target.value })}
                style={inputStyle} placeholder="e.g. Report, Research…" />
            </Field>
            <Field label="Description">
              <textarea defaultValue={doc.description || ''} onBlur={e => updateMeta({ description: e.target.value })}
                rows={3} style={{ ...inputStyle, resize: 'vertical', height: 'auto', paddingTop: 6 }}
                placeholder="Brief document description" />
            </Field>
            <Field label="Published">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" defaultChecked={doc.published}
                  onChange={e => updateMeta({ published: e.target.checked })} />
                <span style={{ fontSize: 12 }}>Publicly accessible via live link</span>
              </label>
            </Field>
            <div style={{ background: '#f3f8ff', border: '1px solid #c8dff8', borderRadius: 6, padding: 10 }}>
              <div style={{ fontSize: 11, color: '#666', marginBottom: 4 }}>Document ID</div>
              <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#2b579a' }}>{doc.id}</div>
              <div style={{ fontSize: 11, color: '#666', marginTop: 8, marginBottom: 4 }}>Version</div>
              <div style={{ fontSize: 12, fontWeight: 600, color: '#1f1f1f' }}>v{doc.version}</div>
              <div style={{ fontSize: 11, color: '#666', marginTop: 8, marginBottom: 4 }}>Stats</div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {[['Views', doc.views || 0], ['Downloads', doc.downloads || 0]].map(([k, v]) => (
                  <div key={k as string} style={{ textAlign: 'center', background: '#fff', borderRadius: 4, padding: '6px 4px', border: '1px solid #e0e0e0' }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#2b579a' }}>{v}</div>
                    <div style={{ fontSize: 10, color: '#888' }}>{k}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {panel === 'share' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: '#f3f8ff', border: '1px solid #c8dff8', borderRadius: 6, padding: 12 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Live Document URL</div>
              <div style={{ fontSize: 11, fontFamily: 'monospace', color: '#2b579a', wordBreak: 'break-all', marginBottom: 8 }}>
                {typeof window !== 'undefined' ? `${window.location.origin}/d/${doc.id}` : `/d/${doc.id}`}
              </div>
              <button onClick={() => {
                const url = `${window.location.origin}/d/${doc.id}`
                navigator.clipboard?.writeText(url)
              }} style={{ ...btnStyle, width: '100%' }}>Copy Link</button>
            </div>
            <Field label="Access">
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                <input type="checkbox" defaultChecked={doc.published}
                  onChange={e => updateMeta({ published: e.target.checked })} />
                <span style={{ fontSize: 12 }}>Anyone with the link can view</span>
              </label>
            </Field>
            <a href={`/d/${doc.id}`} target="_blank" style={{ ...btnStyle, textAlign: 'center', textDecoration: 'none', display: 'block' }}>
              Open Live Document →
            </a>
          </div>
        )}

        {panel === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, color: '#666' }}>Version history is tracked automatically with each save.</div>
            <div style={{ background: '#f3f8ff', border: '1px solid #c8dff8', borderRadius: 6, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600 }}>v{doc.version} — Current</div>
                  <div style={{ fontSize: 11, color: '#888' }}>Last modified {doc.updated_at ? new Date(doc.updated_at).toLocaleString() : '—'}</div>
                </div>
                <span style={{ background: '#27ae60', color: '#fff', fontSize: 10, padding: '2px 6px', borderRadius: 3 }}>Current</span>
              </div>
            </div>
            <div style={{ fontSize: 11, color: '#888', textAlign: 'center', marginTop: 8 }}>
              Full version diff and restore coming soon.
            </div>
          </div>
        )}

        {panel === 'comments' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ fontSize: 12, color: '#666' }}>Select text in the document to add a comment.</div>
            <button onClick={() => {
              const sel = window.getSelection()?.toString()
              if (sel) alert(`Adding comment to: "${sel}"`)
            }} style={btnStyle}>
              + New Comment
            </button>
            <div style={{ fontSize: 11, color: '#888', textAlign: 'center', marginTop: 8 }}>
              No comments yet. Comments panel coming soon.
            </div>
          </div>
        )}

      </div>
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ fontSize: 11, color: '#666', display: 'block', marginBottom: 4, fontWeight: 500 }}>{label}</label>
      {children}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%', height: 28, fontSize: 12, border: '1px solid #c8c8c8',
  borderRadius: 3, padding: '0 8px', boxSizing: 'border-box',
  outline: 'none',
}

const btnStyle: React.CSSProperties = {
  background: '#2b579a', color: '#fff', border: 'none',
  borderRadius: 3, padding: '6px 12px', fontSize: 12,
  cursor: 'pointer', fontWeight: 500,
}
