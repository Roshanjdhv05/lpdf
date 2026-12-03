'use client'

import { motion } from 'framer-motion'
import {
  Type,
  Layers,
  FileUp,
  Save,
  Download,
  ShieldCheck,
} from 'lucide-react'

const FEATURES = [
  {
    icon: Type,
    title: 'Rich Text Editor',
    description: 'Familiar Word-style formatting and editing tools.',
  },
  {
    icon: Layers,
    title: 'Multi-Page Documents',
    description: 'Create structured documents with automatic page handling.',
  },
  {
    icon: FileUp,
    title: 'PDF Import',
    description: 'Bring existing PDF documents into your workspace.',
  },
  {
    icon: Save,
    title: 'Automatic Saving',
    description: 'Keep your work saved without constantly pressing Ctrl+S.',
  },
  {
    icon: Download,
    title: 'Flexible Export',
    description: 'Download your documents in supported formats.',
  },
  {
    icon: ShieldCheck,
    title: 'Native LPDF Format',
    description: 'A dedicated document format designed for the LivePDF ecosystem.',
  },
]

export default function Features() {
  return (
    <section id="features" className="py-20 sm:py-24 px-4 sm:px-6 bg-[#FAF9FF]">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold mb-4">
            Why LivePDF?
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171329]">
            A better way to work with documents.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map(({ icon: Icon, title, description }, idx) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              whileHover={{ y: -3 }}
              className="group rounded-2xl bg-white border border-[#6D28D9]/10 p-6 shadow-sm shadow-[#4C1D95]/5 hover:border-[#6D28D9]/25 hover:shadow-md hover:shadow-[#4C1D95]/10 transition-all"
            >
              <div className="w-11 h-11 rounded-xl bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center mb-4 group-hover:bg-[#6D28D9] group-hover:text-white transition-colors">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-[#171329] mb-1.5">{title}</h3>
              <p className="text-sm text-[#77718A] leading-relaxed">{description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
