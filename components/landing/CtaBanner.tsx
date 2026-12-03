'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'framer-motion'
import { FileText } from 'lucide-react'

export default function CtaBanner() {
  const prefersReducedMotion = useReducedMotion()

  return (
    <section className="py-16 sm:py-20 px-4 sm:px-6 bg-[#FAF9FF]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#4C1D95] via-[#6D28D9] to-[#8B5CF6] px-8 py-12 sm:px-14 sm:py-16 text-white shadow-2xl shadow-[#4C1D95]/20"
        >
          {/* Subtle animated document illustration on the right */}
          <div
            aria-hidden="true"
            className="hidden md:flex items-center gap-4 pointer-events-none absolute right-52 top-1/2 -translate-y-1/2 opacity-25"
          >
            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [0, -6, 0] }}
              transition={
                prefersReducedMotion
                  ? undefined
                  : { duration: 5, repeat: Infinity, ease: 'easeInOut' }
              }
              className="w-20 h-28 rounded-xl bg-white/90 p-3 -rotate-6 shadow-lg"
            >
              <div className="h-2 w-10 bg-[#6D28D9] rounded mb-2" />
              <div className="h-1.5 w-full bg-[#6D28D9]/40 rounded mb-1" />
              <div className="h-1.5 w-4/5 bg-[#6D28D9]/40 rounded mb-1" />
              <div className="h-1.5 w-3/5 bg-[#6D28D9]/40 rounded" />
            </motion.div>

            <motion.div
              animate={prefersReducedMotion ? undefined : { y: [0, 6, 0] }}
              transition={
                prefersReducedMotion
                  ? undefined
                  : { duration: 5.5, repeat: Infinity, ease: 'easeInOut' }
              }
              className="w-20 h-28 rounded-xl bg-white p-3 rotate-6 shadow-lg flex flex-col justify-between"
            >
              <FileText className="w-5 h-5 text-[#6D28D9]" />
              <div className="space-y-1">
                <div className="h-1.5 w-full bg-[#6D28D9]/40 rounded" />
                <div className="h-1.5 w-2/3 bg-[#6D28D9]/40 rounded" />
              </div>
            </motion.div>
          </div>

          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-3">
                Your next document starts here.
              </h2>
              <p className="text-base sm:text-lg text-[#EDE9FE]/90">
                Create, edit and manage your documents with LivePDF.
              </p>
            </div>

            <Link
              href="/signup"
              className="inline-flex items-center justify-center px-7 py-3.5 rounded-xl bg-white text-[#4C1D95] font-semibold text-sm sm:text-base shadow-lg hover:bg-[#EDE9FE] transition-colors shrink-0"
            >
              Start Creating Free →
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
