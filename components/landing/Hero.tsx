'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import {
  FileText,
  ArrowLeftRight,
  Sparkles,
  ArrowRight,
  Play,
  Bold,
  Italic,
  Underline,
  AlignLeft,
  AlignCenter,
  AlignRight,
  List,
  Table2,
  CheckCircle2,
  Share2,
  Undo2,
  Redo2,
  ChevronDown,
} from 'lucide-react'
import { LivePdfMark } from './Navbar'

const HIGHLIGHTS = [
  { icon: FileText, label: 'Professional document editing' },
  { icon: ArrowLeftRight, label: 'Import and export flexibility' },
  { icon: Sparkles, label: 'Live .lpdf documents' },
]

export default function Hero() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="relative overflow-hidden pt-10 pb-20 sm:pt-14 sm:pb-28 px-4 sm:px-6">
      {/* Subtle controlled lavender wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_75%_60%_at_70%_20%,rgba(139,92,246,0.16),rgba(237,233,254,0.45)_45%,transparent_75%)]"
      />

      <div className="relative max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        {/* Left Copy Column */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
          className="lg:col-span-5 text-left"
        >
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EDE9FE] border border-[#6D28D9]/15 text-[#4C1D95] text-xs font-semibold tracking-wide mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#6D28D9]" />
            Online Word-Class Document Workspace
          </div>

          <h1 className="text-4xl sm:text-5xl xl:text-[54px] font-bold tracking-tight text-[#171329] leading-[1.08] mb-5">
            Your documents.{' '}
            <span className="block">Your workspace.</span>{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6]">
              Your way.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-[#77718A] leading-relaxed mb-7 max-w-xl">
            Create, edit, and manage professional documents with a powerful online editor.
            Import PDFs, work just like Microsoft Word, and save everything in LivePDF&apos;s
            native <code className="px-1.5 py-0.5 rounded bg-[#EDE9FE] text-[#4C1D95] text-sm font-semibold">.lpdf</code> format.
          </p>

          {/* 3 Clear Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
            {HIGHLIGHTS.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2.5 bg-white border border-[#6D28D9]/10 rounded-xl px-3 py-2.5 shadow-sm shadow-[#4C1D95]/5"
              >
                <div className="w-7 h-7 rounded-lg bg-[#EDE9FE] flex items-center justify-center shrink-0 text-[#6D28D9]">
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs font-medium text-[#171329] leading-snug">{label}</span>
              </div>
            ))}
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-wrap items-center gap-3.5 mb-5">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#4C1D95] shadow-md shadow-[#6D28D9]/25 hover:shadow-lg hover:shadow-[#6D28D9]/30 transition-all"
            >
              <span>Start Creating</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <a
              href="#editor-showcase"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-semibold text-[#171329] bg-white border border-[#6D28D9]/20 hover:border-[#6D28D9]/40 hover:bg-[#EDE9FE]/30 shadow-sm transition-all"
            >
              <Play className="w-3.5 h-3.5 text-[#6D28D9] fill-[#6D28D9]" />
              <span>Explore the Editor</span>
            </a>
          </div>

          <p className="text-xs sm:text-sm text-[#77718A] flex items-center gap-2">
            <span className="inline-block w-6 h-px bg-[#6D28D9]/30" />
            Everything you need to create and manage documents in one place.
          </p>
        </motion.div>

        {/* Right Hero Visual — 3D Browser Mockup of LivePDF Editor */}
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1, ease: 'easeOut' }}
          className="lg:col-span-7 relative"
        >
          {/* Soft lavender glow behind editor */}
          <div
            aria-hidden="true"
            className="absolute -inset-4 sm:-inset-8 rounded-[32px] bg-gradient-to-tr from-[#EDE9FE] via-[#8B5CF6]/15 to-[#FAF9FF] blur-2xl opacity-90"
          />

          <motion.div
            animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
            transition={
              prefersReducedMotion
                ? undefined
                : { duration: 6, repeat: Infinity, ease: 'easeInOut' }
            }
            className="relative lg:[transform:perspective(1400px)_rotateY(-5deg)_rotateX(2deg)] transition-transform duration-500 hover:lg:[transform:perspective(1400px)_rotateY(-2deg)_rotateX(1deg)]"
          >
            {/* Browser Window Frame */}
            <div className="rounded-2xl overflow-hidden bg-white border border-[#6D28D9]/15 shadow-2xl shadow-[#4C1D95]/15">
              {/* Browser Top Chrome */}
              <div className="bg-[#F8F7FC] border-b border-[#E7E3F3] px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FCA5A5]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FCD34D]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#86EFAC]" />
                </div>

                <div className="flex-1 max-w-xs mx-auto bg-white border border-[#E7E3F3] rounded-md px-3 py-1 text-[11px] text-[#77718A] text-center truncate">
                  app.livepdf.io/dashboard/q4-proposal
                </div>

                <div className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#4C1D95] text-[10px] font-semibold">
                  <span>.lpdf</span>
                </div>
              </div>

              {/* LivePDF App Header */}
              <div className="bg-white border-b border-gray-200 px-3 sm:px-4 py-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <LivePdfMark size={24} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-semibold text-[#171329] truncate">
                        Product_Strategy_2026.lpdf
                      </span>
                      <span className="hidden sm:inline-flex px-1.5 py-0.5 rounded text-[9px] font-semibold bg-[#EDE9FE] text-[#6D28D9]">
                        .LPDF
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <div className="flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 border border-emerald-200/70 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span className="hidden sm:inline font-medium">All changes saved</span>
                    <span className="sm:hidden font-medium">Saved</span>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#6D28D9] text-white text-[11px] font-semibold shadow-sm">
                    <Share2 className="w-3 h-3" />
                    <span>Share</span>
                  </span>
                </div>
              </div>

              {/* Word-Style Formatting Toolbar */}
              <div className="bg-[#FAFAFC] border-b border-gray-200 px-3 py-1.5 flex items-center gap-1 sm:gap-1.5 overflow-x-auto text-[#4B455C]">
                <span className="p-1 rounded hover:bg-gray-200/70">
                  <Undo2 className="w-3.5 h-3.5" />
                </span>
                <span className="p-1 rounded hover:bg-gray-200/70">
                  <Redo2 className="w-3.5 h-3.5" />
                </span>
                <span className="w-px h-4 bg-gray-300 mx-0.5 shrink-0" />
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white border border-gray-200 text-[11px] font-medium shrink-0">
                  Calibri <ChevronDown className="w-3 h-3 text-gray-400" />
                </span>
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-gray-200 text-[11px] font-medium shrink-0">
                  11pt <ChevronDown className="w-3 h-3 text-gray-400" />
                </span>
                <span className="w-px h-4 bg-gray-300 mx-0.5 shrink-0" />
                <span className="p-1 rounded bg-[#EDE9FE] text-[#6D28D9]">
                  <Bold className="w-3.5 h-3.5" />
                </span>
                <span className="p-1 rounded hover:bg-gray-200/70">
                  <Italic className="w-3.5 h-3.5" />
                </span>
                <span className="p-1 rounded hover:bg-gray-200/70">
                  <Underline className="w-3.5 h-3.5" />
                </span>
                <span className="w-px h-4 bg-gray-300 mx-0.5 shrink-0" />
                <span className="p-1 rounded bg-gray-200/80 text-[#171329]">
                  <AlignLeft className="w-3.5 h-3.5" />
                </span>
                <span className="p-1 rounded hover:bg-gray-200/70">
                  <AlignCenter className="w-3.5 h-3.5" />
                </span>
                <span className="p-1 rounded hover:bg-gray-200/70">
                  <AlignRight className="w-3.5 h-3.5" />
                </span>
                <span className="hidden sm:inline-flex w-px h-4 bg-gray-300 mx-0.5 shrink-0" />
                <span className="hidden sm:inline-flex p-1 rounded hover:bg-gray-200/70">
                  <List className="w-3.5 h-3.5" />
                </span>
                <span className="hidden sm:inline-flex p-1 rounded hover:bg-gray-200/70">
                  <Table2 className="w-3.5 h-3.5" />
                </span>
              </div>

              {/* Light Grey Application Canvas + White Document Sheet */}
              <div className="bg-[#ECECEF] p-3 sm:p-5 flex gap-3 sm:gap-4">
                {/* Mini Page Thumbnails Rail */}
                <div className="hidden sm:flex flex-col gap-2.5 w-16 shrink-0">
                  <div className="rounded-md bg-white border-2 border-[#6D28D9] p-1.5 shadow-sm">
                    <div className="h-1.5 w-8 bg-[#6D28D9]/70 rounded mb-1" />
                    <div className="h-1 w-full bg-gray-200 rounded mb-0.5" />
                    <div className="h-1 w-4/5 bg-gray-200 rounded mb-1.5" />
                    <div className="h-5 w-full rounded bg-[#EDE9FE]" />
                    <div className="mt-1 text-[9px] font-bold text-[#6D28D9] text-center">1</div>
                  </div>
                  <div className="rounded-md bg-white/85 border border-gray-300 p-1.5 opacity-80">
                    <div className="h-1 w-7 bg-gray-300 rounded mb-1" />
                    <div className="h-1 w-full bg-gray-200 rounded mb-0.5" />
                    <div className="h-1 w-3/4 bg-gray-200 rounded mb-0.5" />
                    <div className="h-1 w-5/6 bg-gray-200 rounded" />
                    <div className="mt-1.5 text-[9px] font-medium text-gray-500 text-center">2</div>
                  </div>
                </div>

                {/* White Centered Document Page */}
                <div className="flex-1 bg-white rounded-sm shadow-md border border-gray-200/90 p-5 sm:p-7 text-left min-h-[270px] sm:min-h-[300px]">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2 mb-4 text-[10px] text-gray-400">
                    <span>LIVEPDF WORKSPACE · EDITION 2026</span>
                    <span>Page 1</span>
                  </div>

                  <h2 className="text-lg sm:text-xl font-bold text-[#171329] tracking-tight mb-2">
                    Welcome to LivePDF
                  </h2>
                  <p className="text-xs sm:text-[13px] text-[#4B455C] leading-relaxed mb-4">
                    Write, format, and structure multi-page documents directly in your browser with
                    familiar Word-grade typography, tables, and margins — saved automatically in{' '}
                    <span className="font-semibold text-[#6D28D9]">.lpdf</span> format.
                  </p>

                  {/* Embedded Document Visual Block */}
                  <div className="rounded-lg overflow-hidden border border-[#EDE9FE] bg-gradient-to-br from-[#EDE9FE]/80 via-[#DDD6FE]/60 to-[#C4B5FD]/50 p-4 mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold text-[#4C1D95]">
                        Q4 Document Pipeline Summary
                      </span>
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/80 text-[#6D28D9]">
                        A4 · 96 DPI
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { k: 'Format', v: 'Native .LPDF' },
                        { k: 'Layout', v: 'Word A4 Grid' },
                        { k: 'Status', v: 'Auto-Synced' },
                      ].map((cell) => (
                        <div key={cell.k} className="bg-white/85 rounded-md px-2.5 py-2 border border-white">
                          <div className="text-[9px] uppercase tracking-wider text-[#77718A]">{cell.k}</div>
                          <div className="text-[11px] font-semibold text-[#171329]">{cell.v}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2 w-full bg-gray-100 rounded" />
                    <div className="h-2 w-11/12 bg-gray-100 rounded" />
                    <div className="h-2 w-4/5 bg-gray-100 rounded" />
                  </div>
                </div>
              </div>

              {/* Bottom Status Bar */}
              <div className="bg-white border-t border-gray-200 px-4 py-1.5 flex items-center justify-between text-[11px] text-[#77718A]">
                <div className="flex items-center gap-3">
                  <span className="font-medium text-[#171329]">Page 1 of 2</span>
                  <span className="hidden sm:inline">248 words</span>
                </div>
                <div className="flex items-center gap-2">
                  <span>100%</span>
                  <span className="w-16 h-1 rounded-full bg-[#EDE9FE] overflow-hidden">
                    <span className="block w-1/2 h-full bg-[#6D28D9]" />
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
