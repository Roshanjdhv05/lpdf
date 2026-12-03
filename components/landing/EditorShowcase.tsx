'use client'

import { useEffect, useRef, useState } from 'react'
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion'
import {
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  ListOrdered,
  Table2,
  Download,
  Printer,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileText,
  ChevronDown,
} from 'lucide-react'
import { LivePdfMark } from './Navbar'

const TYPED_SENTENCE =
  'LivePDF brings the precision of desktop word processing directly to the browser — preserving margins, headings, tables, and page boundaries.'

export default function EditorShowcase() {
  const prefersReducedMotion = useReducedMotion()
  const containerRef = useRef<HTMLDivElement>(null)
  const [typedCount, setTypedCount] = useState(prefersReducedMotion ? TYPED_SENTENCE.length : 0)
  const [isDesktop, setIsDesktop] = useState(false)

  // Track viewport width to limit 3D tilt to desktop pointers
  useEffect(() => {
    const check = () => setIsDesktop(window.innerWidth >= 1024)
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Gentle typing loop inside the showcase document
  useEffect(() => {
    if (prefersReducedMotion) {
      setTypedCount(TYPED_SENTENCE.length)
      return
    }
    let idx = 0
    let pauseTimer: ReturnType<typeof setTimeout> | null = null
    const interval = setInterval(() => {
      idx += 1
      if (idx <= TYPED_SENTENCE.length) {
        setTypedCount(idx)
      } else {
        clearInterval(interval)
        pauseTimer = setTimeout(() => {
          idx = 0
          setTypedCount(0)
        }, 3200)
      }
    }, 34)

    return () => {
      clearInterval(interval)
      if (pauseTimer) clearTimeout(pauseTimer)
    }
  }, [prefersReducedMotion, typedCount === 0])

  const mouseX = useMotionValue(0)
  const mouseY = useMotionValue(0)
  const smoothX = useSpring(mouseX, { stiffness: 120, damping: 20 })
  const smoothY = useSpring(mouseY, { stiffness: 120, damping: 20 })
  const rotateY = useTransform(smoothX, [-0.5, 0.5], [-3, 3])
  const rotateX = useTransform(smoothY, [-0.5, 0.5], [2.5, -2.5])

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !isDesktop || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    mouseX.set(nx)
    mouseY.set(ny)
  }

  const handleMouseLeave = () => {
    mouseX.set(0)
    mouseY.set(0)
  }

  const enableTilt = isDesktop && !prefersReducedMotion

  return (
    <section id="editor-showcase" className="py-20 sm:py-24 px-4 sm:px-6 bg-white border-y border-[#6D28D9]/10">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold mb-4">
            Workspace Showcase
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171329] mb-3">
            A familiar editor. A smarter document experience.
          </h2>
          <p className="text-base text-[#77718A]">
            Navigate multi-page outlines, format with Word-compatible typography, and export when ready.
          </p>
        </motion.div>

        <div
          ref={containerRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="relative max-w-6xl mx-auto [perspective:1400px]"
        >
          {/* Controlled soft lavender backdrop */}
          <div
            aria-hidden="true"
            className="absolute -inset-4 rounded-3xl bg-gradient-to-b from-[#EDE9FE]/80 via-[#FAF9FF] to-[#EDE9FE]/50 blur-xl"
          />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.55 }}
            style={enableTilt ? { rotateX, rotateY, transformStyle: 'preserve-3d' } : undefined}
            className="relative rounded-2xl overflow-hidden bg-white border border-[#6D28D9]/15 shadow-2xl shadow-[#4C1D95]/10"
          >
            {/* Top Application Bar */}
            <div className="bg-white border-b border-gray-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <LivePdfMark size={26} />
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#171329]">
                      Annual_Product_Overview.lpdf
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#4C1D95] text-[10px] font-bold">
                      .LPDF
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2.5 py-1 rounded-full font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  All changes saved
                </span>

                <button
                  type="button"
                  tabIndex={-1}
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 text-xs font-medium text-[#171329] bg-white"
                >
                  <Printer className="w-3.5 h-3.5 text-[#77718A]" />
                  <span>Print PDF</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold shadow-sm"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download .lpdf</span>
                </button>
              </div>
            </div>

            {/* Formatting Toolbar */}
            <div className="bg-[#FAFAFC] border-b border-gray-200 px-4 py-2 flex items-center gap-1.5 overflow-x-auto text-[#4B455C]">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-gray-200 text-xs font-medium shrink-0">
                Heading 1 <ChevronDown className="w-3 h-3 text-gray-400" />
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-gray-200 text-xs font-medium shrink-0">
                Calibri <ChevronDown className="w-3 h-3 text-gray-400" />
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-gray-200 text-xs font-medium shrink-0">
                11pt <ChevronDown className="w-3 h-3 text-gray-400" />
              </span>
              <span className="w-px h-4 bg-gray-300 mx-1 shrink-0" />
              <span className="p-1.5 rounded bg-[#EDE9FE] text-[#6D28D9] shrink-0">
                <Bold className="w-3.5 h-3.5" />
              </span>
              <span className="p-1.5 rounded hover:bg-gray-200/70 shrink-0">
                <Italic className="w-3.5 h-3.5" />
              </span>
              <span className="p-1.5 rounded hover:bg-gray-200/70 shrink-0">
                <Underline className="w-3.5 h-3.5" />
              </span>
              <span className="w-px h-4 bg-gray-300 mx-1 shrink-0" />
              <span className="p-1.5 rounded bg-gray-200/80 text-[#171329] shrink-0">
                <AlignLeft className="w-3.5 h-3.5" />
              </span>
              <span className="p-1.5 rounded hover:bg-gray-200/70 shrink-0">
                <AlignCenter className="w-3.5 h-3.5" />
              </span>
              <span className="p-1.5 rounded hover:bg-gray-200/70 shrink-0">
                <AlignRight className="w-3.5 h-3.5" />
              </span>
              <span className="w-px h-4 bg-gray-300 mx-1 shrink-0" />
              <span className="p-1.5 rounded hover:bg-gray-200/70 shrink-0">
                <List className="w-3.5 h-3.5" />
              </span>
              <span className="p-1.5 rounded hover:bg-gray-200/70 shrink-0">
                <ListOrdered className="w-3.5 h-3.5" />
              </span>
              <span className="p-1.5 rounded hover:bg-gray-200/70 shrink-0">
                <Table2 className="w-3.5 h-3.5" />
              </span>
            </div>

            {/* Editor Body: Left Navigation Panel + Light-Grey Canvas */}
            <div className="grid grid-cols-1 md:grid-cols-12 bg-[#ECECEF]">
              {/* Left Document Navigation Panel */}
              <aside className="hidden md:flex md:col-span-3 flex-col justify-between bg-[#F7F6FB] border-r border-gray-200 p-4 text-left">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#77718A] mb-3">
                    Document Outline
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    <li className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#EDE9FE] text-[#4C1D95] font-semibold">
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">1. Executive Summary</span>
                    </li>
                    <li className="px-2.5 py-1.5 rounded-lg text-[#4B455C] hover:bg-white/80 truncate">
                      2. Key Formatting Specs
                    </li>
                    <li className="px-2.5 py-1.5 rounded-lg text-[#4B455C] hover:bg-white/80 truncate">
                      3. Page Layout Grid
                    </li>
                    <li className="px-2.5 py-1.5 rounded-lg text-[#4B455C] hover:bg-white/80 truncate">
                      4. Export &amp; .LPDF Archive
                    </li>
                  </ul>
                </div>

                <div className="pt-4 border-t border-gray-200">
                  <div className="text-[11px] font-semibold text-[#77718A] mb-2">Pages</div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-md bg-white border-2 border-[#6D28D9] p-2 shadow-sm">
                      <div className="h-1.5 w-8 bg-[#6D28D9]/70 rounded mb-1" />
                      <div className="h-1 w-full bg-gray-200 rounded mb-0.5" />
                      <div className="h-1 w-3/4 bg-gray-200 rounded" />
                      <div className="mt-2 text-[9px] font-bold text-[#6D28D9] text-center">Page 1</div>
                    </div>
                    <div className="rounded-md bg-white border border-gray-200 p-2 opacity-80">
                      <div className="h-1.5 w-7 bg-gray-300 rounded mb-1" />
                      <div className="h-1 w-full bg-gray-200 rounded mb-0.5" />
                      <div className="h-1 w-2/3 bg-gray-200 rounded" />
                      <div className="mt-2 text-[9px] text-gray-500 text-center">Page 2</div>
                    </div>
                  </div>
                </div>
              </aside>

              {/* Central White Document Canvas */}
              <div className="md:col-span-9 p-4 sm:p-8 flex justify-center">
                <div className="w-full max-w-2xl bg-white rounded-sm shadow-lg border border-gray-200/80 p-6 sm:p-10 text-left min-h-[340px]">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3 mb-6 text-[11px] text-gray-400">
                    <span>Header · LivePDF Editorial Document</span>
                    <span>A4 · 25.4mm Margins</span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-normal text-[#2E74B5] mb-3 tracking-tight">
                    1. Executive Summary
                  </h3>

                  <p className="text-sm sm:text-[15px] text-[#171329] leading-relaxed mb-5 min-h-[68px]">
                    {TYPED_SENTENCE.slice(0, typedCount)}
                    <span
                      aria-hidden="true"
                      className="inline-block w-[2px] h-4 bg-[#6D28D9] ml-0.5 align-middle animate-pulse"
                    />
                  </p>

                  {/* Embedded Clean Table */}
                  <div className="border border-gray-200 rounded-lg overflow-hidden mb-4">
                    <div className="grid grid-cols-3 bg-[#F5F3FF] border-b border-gray-200 text-xs font-semibold text-[#4C1D95] px-3 py-2">
                      <span>Capability</span>
                      <span>Standard</span>
                      <span>Status</span>
                    </div>
                    <div className="grid grid-cols-3 text-xs text-[#171329] px-3 py-2 border-b border-gray-100">
                      <span>Page Size</span>
                      <span>A4 (794 × 1123px)</span>
                      <span className="text-emerald-700 font-medium">Exact 96 DPI</span>
                    </div>
                    <div className="grid grid-cols-3 text-xs text-[#171329] px-3 py-2">
                      <span>Typography</span>
                      <span>Calibri / Carlito 11pt</span>
                      <span className="text-[#6D28D9] font-medium">Active</span>
                    </div>
                  </div>

                  <div className="pt-4 mt-4 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                    <span>Confidential · Internal Workspace</span>
                    <span>1 / 2</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Page Controls */}
            <div className="bg-white border-t border-gray-200 px-4 py-2 flex items-center justify-between text-xs text-[#77718A]">
              <div className="flex items-center gap-2">
                <span className="p-1 rounded hover:bg-gray-100 text-[#171329]">
                  <ChevronLeft className="w-3.5 h-3.5" />
                </span>
                <span className="font-medium text-[#171329]">Page 1 of 2</span>
                <span className="p-1 rounded hover:bg-gray-100 text-[#171329]">
                  <ChevronRight className="w-3.5 h-3.5" />
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span>Zoom: 100%</span>
                <span className="hidden sm:inline text-[#6D28D9] font-medium">Auto-saved</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
