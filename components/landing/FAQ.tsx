'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronDown } from 'lucide-react'

const FAQS = [
  {
    question: 'What is LivePDF?',
    answer:
      'LivePDF is a browser-based document creation and editing platform where you can write, format, organize multi-page documents, import PDFs, and work with the native .lpdf document format.',
  },
  {
    question: 'Is LivePDF similar to Microsoft Word?',
    answer:
      'Yes. The LivePDF editor is designed around a familiar Word-style experience — complete with a ribbon toolbar, A4 page dimensions, Calibri/Carlito typography, headers and footers, tables, and automatic page breaks.',
  },
  {
    question: 'What is the .lpdf format?',
    answer:
      'The .lpdf format is LivePDF’s dedicated document container designed around persistent document identity, clean HTML/CSS fidelity in the browser, and future synchronized document experiences.',
  },
  {
    question: 'Can I import existing PDFs?',
    answer:
      'Yes. You can upload existing PDF files from your dashboard to convert and edit them directly inside the LivePDF workspace.',
  },
  {
    question: 'Can I export documents as PDF?',
    answer:
      'You can download your document in LivePDF’s .lpdf format and use the built-in print/PDF export workflow from the editor and viewer to save a standard PDF copy.',
  },
  {
    question: 'Do I need to install software?',
    answer:
      'No installation is required. LivePDF runs directly in modern web browsers on desktop, laptop, and tablet.',
  },
  {
    question: 'Are my documents saved automatically?',
    answer:
      'Yes. Changes in the LivePDF editor auto-save to your workspace automatically so you do not have to keep pressing Ctrl+S.',
  },
]

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  return (
    <section id="faq" className="py-20 sm:py-24 px-4 sm:px-6 bg-[#FAF9FF] border-t border-[#6D28D9]/10">
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center mb-12"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold mb-4">
            FAQ
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171329]">
            Frequently asked questions
          </h2>
        </motion.div>

        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={item.question}
                className={`rounded-2xl bg-white border transition-colors ${
                  isOpen ? 'border-[#6D28D9]/30 shadow-sm' : 'border-[#6D28D9]/10'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                >
                  <span className="text-sm sm:text-base font-semibold text-[#171329]">
                    {item.question}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ duration: 0.2 }}
                    className="w-7 h-7 rounded-lg bg-[#EDE9FE]/70 text-[#6D28D9] flex items-center justify-center shrink-0"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </motion.span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeOut' }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 text-sm text-[#77718A] leading-relaxed border-t border-[#EDE9FE]/70 pt-3">
                        {item.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
