'use client'

import { motion } from 'framer-motion'
import { FileEdit, ArrowRight, RefreshCw, FileText } from 'lucide-react'

const BLOCKS = [
  {
    id: 'create-edit',
    title: 'Create & Edit',
    badge: 'Word-Grade Editor',
    description:
      'Enjoy a familiar, powerful editing experience with formatting tools, structured pages and professional document layouts.',
    visual: (
      <div className="rounded-xl bg-[#F3F2F8] border border-[#6D28D9]/10 p-3.5 mb-5">
        <div className="bg-white rounded-lg border border-gray-200/80 shadow-sm overflow-hidden">
          <div className="px-3 py-1.5 bg-[#FAFAFC] border-b border-gray-100 flex items-center gap-1.5">
            <span className="px-1.5 py-0.5 text-[9px] font-semibold bg-[#EDE9FE] text-[#6D28D9] rounded">
              H1
            </span>
            <span className="px-1.5 py-0.5 text-[9px] font-bold text-[#171329]">B</span>
            <span className="px-1.5 py-0.5 text-[9px] italic text-[#77718A]">I</span>
            <span className="px-1.5 py-0.5 text-[9px] underline text-[#77718A]">U</span>
            <span className="ml-auto text-[9px] text-emerald-600 font-medium">Saved</span>
          </div>
          <div className="p-3.5 space-y-2">
            <div className="h-3 w-36 rounded bg-[#171329]/85" />
            <div className="h-2 w-full rounded bg-gray-200" />
            <div className="h-2 w-5/6 rounded bg-gray-200" />
            <div className="pt-1 grid grid-cols-2 gap-2">
              <div className="h-9 rounded bg-[#EDE9FE]/70 border border-[#6D28D9]/10" />
              <div className="h-9 rounded bg-[#F5F3FF] border border-[#6D28D9]/10" />
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'import-export',
    title: 'Import & Export',
    badge: 'Document Pipeline',
    description:
      'Bring your existing documents into LivePDF and export your finished work in supported formats.',
    visual: (
      <div className="rounded-xl bg-[#F3F2F8] border border-[#6D28D9]/10 p-4 mb-5 flex items-center justify-between gap-2 min-h-[154px]">
        {/* Source */}
        <div className="flex flex-col items-center gap-1.5 flex-1">
          <div className="w-12 h-14 rounded-lg bg-white border border-gray-200 shadow-sm flex flex-col items-center justify-center">
            <FileText className="w-5 h-5 text-[#6D28D9]" />
            <span className="text-[9px] font-bold text-[#171329] mt-0.5">PDF</span>
          </div>
          <span className="text-[10px] font-medium text-[#77718A]">PDF / DOCX</span>
        </div>

        <ArrowRight className="w-4 h-4 text-[#8B5CF6] shrink-0" />

        {/* LivePDF Editor */}
        <div className="flex flex-col items-center gap-1.5 flex-1">
          <div className="w-12 h-14 rounded-lg bg-[#EDE9FE] border border-[#6D28D9]/25 shadow-sm flex flex-col items-center justify-center">
            <FileEdit className="w-5 h-5 text-[#6D28D9]" />
            <span className="text-[9px] font-bold text-[#4C1D95] mt-0.5">Edit</span>
          </div>
          <span className="text-[10px] font-medium text-[#4C1D95]">LivePDF</span>
        </div>

        <ArrowRight className="w-4 h-4 text-[#8B5CF6] shrink-0" />

        {/* Output .LPDF */}
        <div className="flex flex-col items-center gap-1.5 flex-1">
          <div className="w-12 h-14 rounded-lg bg-gradient-to-br from-[#6D28D9] to-[#4C1D95] shadow-md shadow-[#6D28D9]/25 flex flex-col items-center justify-center text-white">
            <span className="text-[10px] font-extrabold tracking-wide">.LPDF</span>
          </div>
          <span className="text-[10px] font-medium text-[#171329]">Output</span>
        </div>
      </div>
    ),
  },
  {
    id: 'live-documents',
    title: 'Live Documents',
    badge: 'Persistent Identity',
    description:
      "LivePDF's native document format is designed around persistent document identity and future synchronized updates.",
    visual: (
      <div className="rounded-xl bg-[#F3F2F8] border border-[#6D28D9]/10 p-4 mb-5 flex items-center justify-center gap-3 min-h-[154px]">
        <div className="w-24 rounded-xl bg-white border border-[#6D28D9]/15 p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#EDE9FE] text-[#6D28D9]">
              DOC ID
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          </div>
          <div className="h-2 w-14 bg-[#171329]/80 rounded mb-1.5" />
          <div className="h-1.5 w-full bg-gray-200 rounded mb-1" />
          <div className="h-1.5 w-3/4 bg-gray-200 rounded" />
        </div>

        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#6D28D9] to-[#8B5CF6] text-white flex items-center justify-center shadow-md shadow-[#6D28D9]/25 shrink-0">
          <RefreshCw className="w-4 h-4" />
        </div>

        <div className="w-24 rounded-xl bg-white border border-[#6D28D9]/15 p-3 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#EDE9FE] text-[#4C1D95]">
              .LPDF
            </span>
            <span className="text-[9px] font-semibold text-[#6D28D9]">v1+</span>
          </div>
          <div className="h-2 w-14 bg-[#171329]/80 rounded mb-1.5" />
          <div className="h-1.5 w-full bg-gray-200 rounded mb-1" />
          <div className="h-1.5 w-3/4 bg-gray-200 rounded" />
        </div>
      </div>
    ),
  },
]

export default function ProductIntroduction() {
  return (
    <section id="product" className="py-20 sm:py-24 px-4 sm:px-6 bg-white border-y border-[#6D28D9]/10">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold mb-4">
            Product Overview
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171329] mb-4">
            Everything you need to work with documents.
          </h2>
          <p className="text-base sm:text-lg text-[#77718A] leading-relaxed">
            From creating a document from scratch to managing your own LivePDF files, everything
            happens in one workspace.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8">
          {BLOCKS.map((block, idx) => (
            <motion.div
              key={block.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="rounded-2xl bg-[#FAF9FF] border border-[#6D28D9]/10 p-6 flex flex-col hover:border-[#6D28D9]/25 hover:shadow-lg hover:shadow-[#4C1D95]/5 transition-all"
            >
              {block.visual}
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="text-lg font-bold text-[#171329]">{block.title}</h3>
                <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#4C1D95]">
                  {block.badge}
                </span>
              </div>
              <p className="text-sm text-[#77718A] leading-relaxed">{block.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
