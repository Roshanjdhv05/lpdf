import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import DocCard from '@/components/dashboard/DocCard'

export const revalidate = 0

export default async function DashboardPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: docs } = await supabase
    .from('documents')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })

  return (
    <div style={{ minHeight: '100vh', background: '#FAF9FF' }}>
      {/* Top search bar */}
      <div style={{
        background: '#fff',
        borderBottom: '1px solid #e8edf5',
        padding: '12px 32px',
        display: 'flex', alignItems: 'center', gap: 16,
      }}>
        <div style={{
          flex: 1, display: 'flex', alignItems: 'center', gap: 10,
          background: '#f5f7fb', borderRadius: 50, padding: '10px 20px',
          border: '1.5px solid #e8edf5', maxWidth: 700,
        }}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8a95a3" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input placeholder="Search your documents..." style={{
            background: 'none', border: 'none', outline: 'none',
            fontSize: 14, color: '#1a1a2e', width: '100%',
          }} />
        </div>
        {/* Theme toggle icons */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8a95a3', display: 'flex', alignItems: 'center' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <circle cx="12" cy="12" r="5"/>
              <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
              <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
              <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
              <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
            </svg>
          </button>
          <div style={{ width: 1, height: 20, background: '#e8edf5' }}/>
          <button style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8a95a3', display: 'flex', alignItems: 'center' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
            </svg>
          </button>
        </div>
      </div>

      <div style={{ padding: '0 32px 40px' }}>
        {/* Hero banner */}
        <div style={{
          background: 'linear-gradient(120deg, #dce8ff 0%, #eaf1ff 50%, #d6e8ff 100%)',
          borderRadius: 20, padding: '32px 36px',
          margin: '28px 0 32px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          position: 'relative', overflow: 'hidden',
          minHeight: 160,
        }}>
          {/* Wave background decorative */}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: '100%',
            background: 'radial-gradient(ellipse at 80% 50%, rgba(26,115,232,0.08) 0%, transparent 60%)',
            pointerEvents: 'none',
          }}/>

          <div>
            <h1 style={{ fontSize: 26, fontWeight: 700, color: '#1a1a2e', marginBottom: 6 }}>
              Welcome to <span style={{ color: '#6D28D9' }}>LivePDF</span>
            </h1>
            <p style={{ fontSize: 14, color: '#5f6b7a', marginBottom: 20 }}>Your smart PDF companion</p>
            <div style={{ display: 'flex', gap: 12 }}>
              <Link href="/dashboard/new" style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: '#6D28D9', color: '#fff',
                borderRadius: 50, padding: '11px 22px',
                fontSize: 14, fontWeight: 600, textDecoration: 'none',
                boxShadow: '0 2px 10px rgba(26,115,232,0.35)',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 5v14M5 12h14"/>
                </svg>
                New Document
              </Link>
              <Link href="/dashboard/convert" style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: '#fff', color: '#dc2626',
                borderRadius: 50, padding: '11px 22px',
                fontSize: 14, fontWeight: 600, textDecoration: 'none',
                border: '1.5px solid #fca5a5',
                boxShadow: '0 2px 8px rgba(220,38,38,0.12)',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>
                  <polyline points="16,6 12,2 8,6"/>
                  <line x1="12" y1="2" x2="12" y2="15"/>
                </svg>
                Convert PDF
                <span style={{
                  fontSize: 9, fontWeight: 700, background: '#dc2626', color: '#fff',
                  borderRadius: 4, padding: '1px 5px', letterSpacing: '0.04em',
                }}>NEW</span>
              </Link>
              <Link href="/open" style={{
                display: 'flex', alignItems: 'center', gap: 8,
                background: '#fff', color: '#6D28D9',
                borderRadius: 50, padding: '11px 22px',
                fontSize: 14, fontWeight: 600, textDecoration: 'none',
                border: '1.5px solid #cddcf8',
              }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="16,17 21,12 16,7"/><line x1="21" y1="12" x2="9" y2="12"/>
                  <path d="M9 18H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4"/>
                </svg>
                Upload a File
              </Link>
            </div>
            <p style={{ marginTop: 16, fontSize: 12, color: '#8a95a3' }}>View • Manage • Analyze</p>
          </div>

          {/* 3D doc icon illustration */}
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <div style={{
              width: 140, height: 140,
              background: 'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
              borderRadius: 24, boxShadow: '0 20px 60px rgba(26,115,232,0.4)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transform: 'perspective(400px) rotateY(-10deg) rotateX(5deg)',
            }}>
              <svg width="70" height="70" viewBox="0 0 24 24" fill="none">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" fill="rgba(255,255,255,0.9)"/>
                <polyline points="14,2 14,8 20,8" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5"/>
                <line x1="8" y1="13" x2="16" y2="13" stroke="#6D28D9" strokeWidth="1.5"/>
                <line x1="8" y1="17" x2="13" y2="17" stroke="#6D28D9" strokeWidth="1.5"/>
              </svg>
            </div>
            {/* Floating dots */}
            <div style={{ position: 'absolute', top: 0, right: -20, width: 12, height: 12, borderRadius: '50%', background: '#6D28D9', opacity: 0.7 }}/>
            <div style={{ position: 'absolute', bottom: 10, left: -16, width: 8, height: 8, borderRadius: '50%', background: '#4fa3f7', opacity: 0.6 }}/>
            <div style={{ position: 'absolute', top: 30, left: -24, width: 10, height: 10, borderRadius: '50%', background: '#6D28D9', opacity: 0.4 }}/>
          </div>
        </div>

        {/* Documents section header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 8,
              background: 'linear-gradient(135deg, #6D28D9, #4C1D95)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
              </svg>
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 700, color: '#1a1a2e' }}>My Documents</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* Sort dropdown */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#fff', border: '1.5px solid #e8edf5',
              borderRadius: 8, padding: '7px 14px', fontSize: 13, color: '#5f6b7a',
              cursor: 'pointer',
            }}>
              Sort by: Recent
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M6 9l6 6 6-6"/>
              </svg>
            </div>
            {/* Grid/List toggle */}
            <button style={{
              width: 36, height: 36, borderRadius: 8,
              background: '#6D28D9', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
                <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
              </svg>
            </button>
            <button style={{
              width: 36, height: 36, borderRadius: 8,
              background: '#fff', border: '1.5px solid #e8edf5', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#8a95a3" strokeWidth="2">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
          </div>
        </div>

        {/* Document grid */}
        {!docs || docs.length === 0 ? (
          <div style={{
            background: '#fff', borderRadius: 16, padding: '60px 24px',
            textAlign: 'center', border: '2px dashed #d6e3f8',
          }}>
            <div style={{
              width: 60, height: 60, borderRadius: 16,
              background: 'linear-gradient(135deg, #dce8ff, #c5d8ff)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#6D28D9" strokeWidth="1.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14,2 14,8 20,8"/>
                <line x1="12" y1="18" x2="12" y2="12"/>
                <line x1="9" y1="15" x2="15" y2="15"/>
              </svg>
            </div>
            <h3 style={{ fontSize: 16, fontWeight: 600, color: '#1a1a2e', marginBottom: 8 }}>No documents yet</h3>
            <p style={{ fontSize: 14, color: '#8a95a3', marginBottom: 20 }}>Create your first LivePDF document to get started.</p>
            <Link href="/dashboard/new" style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: '#6D28D9', color: '#fff', borderRadius: 50,
              padding: '10px 22px', fontSize: 14, fontWeight: 600, textDecoration: 'none',
            }}>
              Create first document →
            </Link>
          </div>
        ) : (
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 20,
          }}>
            {docs.map(doc => (
              <DocCard key={doc.id} doc={doc} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
