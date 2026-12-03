import Link from 'next/link'
import { LivePdfMark } from './Navbar'

const FOOTER_COLUMNS = [
  {
    title: 'Product',
    links: [
      { label: 'Features', href: '#features' },
      { label: 'Editor Showcase', href: '#editor-showcase' },
      { label: 'Pricing', href: '#pricing' },
      { label: 'Open .lpdf File', href: '/open' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'Product Overview', href: '#product' },
      { label: 'How It Works', href: '#how-it-works' },
      { label: 'Contact', href: 'mailto:hello@livepdf.app' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'FAQ', href: '#faq' },
      { label: 'Workspace Dashboard', href: '/dashboard' },
      { label: 'Convert PDF', href: '/dashboard/convert' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { label: 'Privacy Policy', href: '#faq' },
      { label: 'Terms of Service', href: '#faq' },
      { label: 'Cookie Policy', href: '#faq' },
    ],
  },
]

export default function Footer() {
  return (
    <footer className="bg-white border-t border-[#6D28D9]/10 text-[#171329]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-8 pb-12 border-b border-[#6D28D9]/10">
          {/* Brand Column */}
          <div className="col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 mb-3">
              <LivePdfMark size={32} />
              <span className="text-lg font-bold tracking-tight text-[#171329]">LivePDF</span>
            </Link>
            <p className="text-sm text-[#77718A] max-w-xs leading-relaxed">
              Your documents. Your workspace. Your way. Modern browser-native editing powered by the .lpdf format.
            </p>
          </div>

          {/* Link Columns */}
          {FOOTER_COLUMNS.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#171329] mb-4">
                {col.title}
              </h3>
              <ul className="space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    {link.href.startsWith('/') ? (
                      <Link
                        href={link.href}
                        className="text-sm text-[#77718A] hover:text-[#6D28D9] transition-colors"
                      >
                        {link.label}
                      </Link>
                    ) : (
                      <a
                        href={link.href}
                        className="text-sm text-[#77718A] hover:text-[#6D28D9] transition-colors"
                      >
                        {link.label}
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom Copyright & Social */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#77718A]">
          <p>© {new Date().getFullYear()} LivePDF. All rights reserved.</p>

          <div className="flex items-center gap-4">
            <a
              href="https://x.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LivePDF on X"
              className="hover:text-[#6D28D9] transition-colors font-medium"
            >
              X
            </a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LivePDF on GitHub"
              className="hover:text-[#6D28D9] transition-colors font-medium"
            >
              GitHub
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LivePDF on LinkedIn"
              className="hover:text-[#6D28D9] transition-colors font-medium"
            >
              LinkedIn
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
