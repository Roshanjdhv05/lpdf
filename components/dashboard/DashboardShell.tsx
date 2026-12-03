'use client'
import { usePathname } from 'next/navigation'
import DashboardSidebar from './Sidebar'
import type { User } from '@supabase/supabase-js'

export default function DashboardShell({
  user,
  children,
}: {
  user: User
  children: React.ReactNode
}) {
  const pathname = usePathname()
  // Editor pages (/dashboard/[id]) get full-screen layout — no sidebar
  // Exclude named routes like /convert, /analytics, /new, /settings
  const NAMED_ROUTES = ['/convert', '/analytics', '/new', '/settings']
  const isEditor =
    /^\/dashboard\/[^/]+$/.test(pathname) &&
    !NAMED_ROUTES.some(r => pathname === '/dashboard' + r || pathname.startsWith('/dashboard' + r + '/'))

  if (isEditor) {
    return <>{children}</>
  }

  return (
    <div style={{ minHeight: '100vh', background: '#FAF9FF', display: 'flex' }}>
      <DashboardSidebar user={user} />
      <main style={{ flex: 1, overflow: 'auto' }}>{children}</main>
    </div>
  )
}
