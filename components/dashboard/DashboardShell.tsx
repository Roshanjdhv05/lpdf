'use client'
import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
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
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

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
    <div className="min-h-screen bg-[#FAF9FF] flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <header className="md:hidden sticky top-0 z-30 h-14 px-4 bg-white border-b border-[#e8edf5] flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <img src="/logo.png" alt="LivePDF" className="w-8 h-8 object-contain rounded-lg" />
          <span className="text-base font-bold text-[#1a1a2e] tracking-tight">LivePDF</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label="Open navigation menu"
          className="p-2 rounded-lg text-[#4B455C] hover:bg-[#EDE9FE]/60 hover:text-[#6D28D9]"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="3" y1="6" x2="21" y2="6" />
            <line x1="3" y1="12" x2="21" y2="12" />
            <line x1="3" y1="18" x2="21" y2="18" />
          </svg>
        </button>
      </header>

      {/* Mobile Drawer Overlay */}
      {mobileNavOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10 h-full">
            <DashboardSidebar user={user} onNavigate={() => setMobileNavOpen(false)} />
          </div>
        </div>
      )}

      {/* Desktop Static Sidebar */}
      <div className="hidden md:flex shrink-0">
        <DashboardSidebar user={user} />
      </div>

      <main className="flex-1 min-w-0 overflow-x-hidden overflow-y-auto">{children}</main>
    </div>
  )
}
