'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { User } from '@supabase/supabase-js'

const navItems = [
  {
    href: '/dashboard',
    label: 'Documents',
    exact: true,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14,2 14,8 20,8"/>
        <line x1="8" y1="13" x2="16" y2="13"/>
        <line x1="8" y1="17" x2="12" y2="17"/>
      </svg>
    ),
  },
  {
    href: '/dashboard/convert',
    label: 'Convert PDF',
    exact: false,
    badge: 'NEW',
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
        <polyline points="14,2 14,8 20,8"/>
        <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor"/>
        <polyline points="16,10 12,6 8,10"/>
        <line x1="12" y1="6" x2="12" y2="16"/>
      </svg>
    ),
  },
  {
    href: '/dashboard/analytics',
    label: 'Analytics',
    exact: false,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <line x1="18" y1="20" x2="18" y2="10"/>
        <line x1="12" y1="20" x2="12" y2="4"/>
        <line x1="6" y1="20" x2="6" y2="14"/>
      </svg>
    ),
  },
  {
    href: '/open',
    label: 'Open .lpdf',
    exact: false,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
      </svg>
    ),
  },
  {
    href: '/lpdf-viewer',
    label: 'LPDF Viewer',
    exact: false,
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
        <circle cx="12" cy="12" r="3"/>
      </svg>
    ),
  },
]

// SVG logo icon matching the screenshots
function LivePDFIcon({ size = 28 }: { size?: number }) {
  return (
    <img
      src="/logo.png"
      alt="LivePDF"
      style={{ width: size, height: size, objectFit: 'contain', flexShrink: 0, borderRadius: 8 }}
    />
  )
}

export default function DashboardSidebar({
  user,
  onNavigate,
}: {
  user: User
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  async function signOut() {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const avatarLetter = user.email?.[0].toUpperCase() ?? 'U'

  return (
    <aside style={{
      width: 240, flexShrink: 0,
      background: '#fff',
      borderRight: '1px solid #e8edf5',
      display: 'flex', flexDirection: 'column',
      minHeight: '100vh',
    }}>
      {/* Logo */}
      <div style={{ padding: '20px 20px 16px', borderBottom: '1px solid #e8edf5' }}>
        <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
          <LivePDFIcon size={34} />
          <span style={{ fontSize: 17, fontWeight: 700, color: '#1a1a2e', letterSpacing: -0.3 }}>LivePDF</span>
        </Link>
      </div>

      {/* New Document button */}
      <div style={{ padding: '14px 16px 4px' }}>
        <Link href="/dashboard/new" style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          background: '#6D28D9', color: '#fff', fontWeight: 600, fontSize: 13,
          borderRadius: 10, padding: '10px 0', textDecoration: 'none',
          boxShadow: '0 2px 8px rgba(26,115,232,0.3)',
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          New Document
        </Link>
      </div>

      {/* Convert PDF button */}
      <div style={{ padding: '6px 16px 8px' }}>
        <Link href="/dashboard/convert" style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          background: 'linear-gradient(135deg, #fff1f2, #ffe4e6)',
          color: '#dc2626', fontWeight: 600, fontSize: 13,
          borderRadius: 10, padding: '9px 0', textDecoration: 'none',
          border: '1.5px solid #fca5a5',
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>
            <polyline points="16,6 12,2 8,6"/>
            <line x1="12" y1="2" x2="12" y2="15"/>
          </svg>
          Convert PDF
          <span style={{
            fontSize: 9, fontWeight: 700, background: '#dc2626', color: '#fff',
            borderRadius: 4, padding: '1px 5px', letterSpacing: '0.05em',
          }}>NEW</span>
        </Link>
      </div>

      {/* Nav items */}
      <nav style={{ flex: 1, padding: '8px 10px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {navItems.map(item => {
          const isActive = item.exact ? pathname === item.href : pathname.startsWith(item.href)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 10, textDecoration: 'none',
              fontSize: 14, fontWeight: isActive ? 600 : 400,
              color: isActive ? '#6D28D9' : '#5f6b7a',
              background: isActive ? '#EDE9FE' : 'transparent',
              transition: 'all 0.15s',
            }}>
              <span style={{ color: isActive ? '#6D28D9' : '#8a95a3' }}>{item.icon}</span>
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* User + sign out */}
      <div style={{ padding: '12px 16px 20px', borderTop: '1px solid #e8edf5' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 4px 10px' }}>
          <div style={{
            width: 32, height: 32, borderRadius: '50%',
            background: 'linear-gradient(135deg, #6D28D9, #4C1D95)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontWeight: 700, fontSize: 13, flexShrink: 0,
          }}>{avatarLetter}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 500, color: '#1a1a2e', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {user.email}
            </div>
          </div>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#8a95a3" strokeWidth="2">
            <path d="M6 9l6 6 6-6"/>
          </svg>
        </div>
        <button onClick={signOut} style={{
          display: 'flex', alignItems: 'center', gap: 8,
          width: '100%', padding: '8px 12px',
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: 13, color: '#5f6b7a', borderRadius: 8,
          textAlign: 'left',
        }}
          onMouseOver={e => { e.currentTarget.style.background = '#f5f7fb'; e.currentTarget.style.color = '#1a1a2e' }}
          onMouseOut={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = '#5f6b7a' }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16,17 21,12 16,7"/>
            <line x1="21" y1="12" x2="9" y2="12"/>
          </svg>
          Sign out
        </button>
      </div>
    </aside>
  )
}
