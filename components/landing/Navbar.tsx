'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { motion, AnimatePresence } from 'framer-motion'
import { Menu, X, ArrowRight } from 'lucide-react'

const NAV_LINKS = [
  { label: 'Product', href: '#product' },
  { label: 'Features', href: '#features' },
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'FAQ', href: '#faq' },
  { label: 'LPDF Viewer', href: '/lpdf-viewer' },
]

export function LivePdfMark({ size = 34 }: { size?: number }) {
  return (
    <img
      src="/logo.png"
      alt="LivePDF"
      style={{ width: size, height: size }}
      className="object-contain shrink-0 rounded-lg"
    />
  )
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header className="sticky top-0 z-50 px-4 sm:px-6 pt-3">
      <div
        className={`max-w-7xl mx-auto rounded-2xl transition-all duration-200 border ${
          scrolled
            ? 'bg-white/92 backdrop-blur-md border-[#6D28D9]/15 shadow-lg shadow-[#4C1D95]/5'
            : 'bg-white/80 backdrop-blur-md border-[#6D28D9]/10 shadow-sm shadow-[#4C1D95]/5'
        }`}
      >
        <div className="flex items-center justify-between h-16 px-4 sm:px-6">
          {/* Left: Logo + Wordmark */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <LivePdfMark size={34} />
            <span className="text-[19px] font-bold tracking-tight text-[#171329] group-hover:text-[#6D28D9] transition-colors">
              LivePDF
            </span>
          </Link>

          {/* Center: Desktop Links */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1 lg:gap-2">
            {NAV_LINKS.map((item) =>
              item.href.startsWith('/') ? (
                <Link
                  key={item.href}
                  href={item.href}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#6D28D9] hover:text-[#4C1D95] hover:bg-[#EDE9FE]/60 transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium text-[#77718A] hover:text-[#171329] hover:bg-[#EDE9FE]/50 transition-colors"
                >
                  {item.label}
                </a>
              )
            )}
          </nav>

          {/* Right: Auth CTAs */}
          <div className="hidden md:flex items-center gap-2.5">
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl text-sm font-medium text-[#171329] hover:text-[#6D28D9] hover:bg-[#EDE9FE]/50 transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#4C1D95] shadow-sm shadow-[#6D28D9]/25 transition-all"
            >
              <span>Get Started</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-xl text-[#171329] hover:bg-[#EDE9FE]/60 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Animated Dropdown */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="md:hidden overflow-hidden border-t border-[#6D28D9]/10"
            >
              <div className="px-4 py-4 space-y-1">
                {NAV_LINKS.map((item) =>
                  item.href.startsWith('/') ? (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#6D28D9] hover:bg-[#EDE9FE]/60 transition-colors"
                    >
                      {item.label}
                    </Link>
                  ) : (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className="block px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#171329] hover:bg-[#EDE9FE]/60 hover:text-[#6D28D9] transition-colors"
                    >
                      {item.label}
                    </a>
                  )
                )}
                <div className="pt-3 mt-3 border-t border-[#6D28D9]/10 flex flex-col gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl text-sm font-medium text-[#171329] border border-[#6D28D9]/15 hover:bg-[#EDE9FE]/40 transition-colors"
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#4C1D95] transition-colors"
                  >
                    Get Started
                  </Link>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
