import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { formatDate } from '@/lib/utils'

export const revalidate = 0

export default async function AnalyticsPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: docs } = await supabase
    .from('documents')
    .select('id, title, views, downloads, version, updated_at, published')
    .eq('user_id', user.id)
    .order('views', { ascending: false })

  const totalViews = docs?.reduce((s, d) => s + (d.views || 0), 0) ?? 0
  const totalDownloads = docs?.reduce((s, d) => s + (d.downloads || 0), 0) ?? 0
  const totalPublished = docs?.filter(d => d.published).length ?? 0

  const stats = [
    {
      label: 'Total Documents',
      value: docs?.length ?? 0,
      color: '#dce8ff',
      iconBg: '#c5d8ff',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" strokeWidth="1.8">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
        </svg>
      ),
      wave: '#c5d8ff',
    },
    {
      label: 'Total Views',
      value: totalViews,
      color: '#ede9fe',
      iconBg: '#ddd6fe',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7c3aed" strokeWidth="1.8">
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
          <circle cx="12" cy="12" r="3"/>
        </svg>
      ),
      wave: '#ddd6fe',
    },
    {
      label: 'Total Downloads',
      value: totalDownloads,
      color: '#d1fae5',
      iconBg: '#a7f3d0',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="1.8">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
      ),
      wave: '#6ee7b7',
    },
    {
      label: 'Published',
      value: totalPublished,
      color: '#fef3c7',
      iconBg: '#fde68a',
      icon: (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="1.8">
          <circle cx="12" cy="12" r="10"/>
          <line x1="2" y1="12" x2="22" y2="12"/>
          <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
        </svg>
      ),
      wave: '#fcd34d',
    },
  ]

  return (
    <div style={{ minHeight: '100vh', background: '#FAF9FF' }}>
      {/* Page header */}
      <div style={{
        background: 'linear-gradient(120deg, #dce8ff 0%, #eaf1ff 50%, #d6e8ff 100%)',
        padding: '32px 36px',
        position: 'relative', overflow: 'hidden',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%', background: 'radial-gradient(ellipse at 80% 50%, rgba(26,115,232,0.08) 0%, transparent 60%)', pointerEvents: 'none' }}/>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#1a1a2e', marginBottom: 6 }}>Analytics</h1>
          <p style={{ fontSize: 14, color: '#5f6b7a' }}>Document performance across all your LivePDFs</p>
        </div>
        {/* 3D icon */}
        <div style={{
          width: 100, height: 100,
          background: 'linear-gradient(135deg, #6D28D9, #4C1D95)',
          borderRadius: 20, boxShadow: '0 16px 48px rgba(26,115,232,0.35)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transform: 'perspective(400px) rotateY(-10deg) rotateX(5deg)',
          flexShrink: 0,
        }}>
          <svg width="50" height="50" viewBox="0 0 24 24" fill="none">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="rgba(255,255,255,0.9)"/>
            <polyline points="14,2 14,8 20,8" stroke="rgba(255,255,255,0.4)" strokeWidth="1.5" fill="none"/>
            <line x1="8" y1="13" x2="16" y2="13" stroke="#6D28D9" strokeWidth="1.5"/>
            <line x1="8" y1="17" x2="13" y2="17" stroke="#6D28D9" strokeWidth="1.5"/>
          </svg>
        </div>
      </div>

      <div style={{ padding: '28px 36px' }}>
        {/* Stat cards */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28,
        }}>
          {stats.map(s => (
            <div key={s.label} style={{
              background: s.color,
              borderRadius: 16, padding: '20px 20px 16px',
              position: 'relative', overflow: 'hidden',
            }}>
              {/* Wave decoration */}
              <svg style={{ position: 'absolute', bottom: 0, right: 0 }} width="80" height="60" viewBox="0 0 80 60">
                <path d="M80,60 L80,20 C60,10 40,40 20,30 C10,25 0,35 0,30 L0,60 Z" fill={s.wave} opacity="0.4"/>
              </svg>

              <div style={{ position: 'relative', zIndex: 1 }}>
                <div style={{
                  width: 44, height: 44, borderRadius: 12, background: s.iconBg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: 12,
                }}>{s.icon}</div>
                <div style={{ fontSize: 28, fontWeight: 800, color: '#1a1a2e', lineHeight: 1 }}>{s.value.toLocaleString()}</div>
                <div style={{ fontSize: 12, color: '#5f6b7a', marginTop: 4 }}>{s.label}</div>
              </div>
            </div>
          ))}
        </div>

        {/* Documents by Views table */}
        <div style={{
          background: '#fff', borderRadius: 16,
          border: '1.5px solid #e8edf5',
          overflow: 'hidden',
          boxShadow: '0 2px 12px rgba(26,115,232,0.05)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '18px 24px', borderBottom: '1.5px solid #e8edf5',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10"/>
                <line x1="12" y1="20" x2="12" y2="4"/>
                <line x1="6" y1="20" x2="6" y2="14"/>
              </svg>
              <h2 style={{ fontSize: 15, fontWeight: 700, color: '#1a1a2e' }}>Documents by Views</h2>
            </div>
            {/* Time range dropdown */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#f5f7fb', border: '1.5px solid #e8edf5',
              borderRadius: 8, padding: '6px 14px', fontSize: 13, color: '#5f6b7a', cursor: 'pointer',
            }}>
              Last 7 Days
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
          </div>

          {!docs?.length ? (
            <div style={{ padding: '48px 24px', textAlign: 'center', color: '#8a95a3', fontSize: 14 }}>
              No documents yet
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ borderBottom: '1.5px solid #e8edf5' }}>
                  {['Title', 'Views', 'Downloads', 'Version', 'Updated'].map((col, i) => (
                    <th key={col} style={{
                      padding: '12px 20px', fontSize: 12, fontWeight: 600, color: '#8a95a3',
                      textAlign: i === 0 ? 'left' : 'center', background: '#fafbfd',
                    }}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {docs.map((doc) => (
                  <tr key={doc.id} style={{ borderBottom: '1px solid #FAF9FF' }}
                    onMouseOver={e => { (e.currentTarget as HTMLTableRowElement).style.background = '#f8f9fd' }}
                    onMouseOut={e => { (e.currentTarget as HTMLTableRowElement).style.background = 'transparent' }}
                  >
                    <td style={{ padding: '14px 20px' }}>
                      <a href={`/dashboard/${doc.id}`} style={{
                        display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none',
                      }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: 8,
                          background: 'linear-gradient(135deg, #6D28D9, #4C1D95)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          <svg width="15" height="15" viewBox="0 0 18 18" fill="none">
                            <rect x="2" y="3" width="10" height="1.4" rx="0.7" fill="white"/>
                            <rect x="2" y="6.5" width="14" height="1.4" rx="0.7" fill="white"/>
                            <rect x="2" y="10" width="11" height="1.4" rx="0.7" fill="white"/>
                          </svg>
                        </div>
                        <span style={{ fontSize: 14, fontWeight: 500, color: '#1a1a2e' }}>
                          {doc.title || 'Untitled Document'}
                        </span>
                      </a>
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center', fontSize: 14, color: '#1a1a2e', fontWeight: 500 }}>
                      {doc.views?.toLocaleString() ?? 0}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center', fontSize: 14, color: '#1a1a2e', fontWeight: 500 }}>
                      {doc.downloads?.toLocaleString() ?? 0}
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center' }}>
                      <span style={{
                        display: 'inline-block',
                        background: '#dce8ff', color: '#6D28D9',
                        fontSize: 12, fontWeight: 700,
                        padding: '3px 10px', borderRadius: 20,
                      }}>v{doc.version}</span>
                    </td>
                    <td style={{ padding: '14px 20px', textAlign: 'center', fontSize: 13, color: '#8a95a3' }}>
                      {formatDate(doc.updated_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}
