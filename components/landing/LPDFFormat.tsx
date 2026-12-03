'use client'

import { motion } from 'framer-motion'
import { CheckCircle2 } from 'lucide-react'
import { LivePdfMark } from './Navbar'

const LPDF_HIGHLIGHTS = [
  'Native LivePDF document identity.',
  'Designed for persistent document references.',
  'Foundation for synchronized document experiences.',
]

export default function LPDFFormat() {
  return (
    <section className="py-20 sm:py-24 px-4 sm:px-6 bg-[#EDE9FE]/65 border-y border-[#6D28D9]/10">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#4C1D95] via-[#5B21B6] to-[#6D28D9] p-8 sm:p-12 lg:p-14 text-white shadow-2xl shadow-[#4C1D95]/20"
        >
          {/* Controlled soft radial highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#8B5CF6]/35 blur-3xl"
          />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7">
              <span className="inline-flex items-center px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold tracking-wide text-[#EDE9FE] mb-5">
                .LPDF Format
              </span>

              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
                Meet the .lpdf format.
              </h2>

              <p className="text-base sm:text-lg text-[#EDE9FE]/90 leading-relaxed mb-8 max-w-xl">
                More than a document extension. A dedicated format built for the LivePDF ecosystem.
              </p>

              <ul className="space-y-3.5">
                {LPDF_HIGHLIGHTS.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm sm:text-base text-white">
                    <CheckCircle2 className="w-5 h-5 text-[#C4B5FD] shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Right Visual Centerpiece: .LPDF File Emblem */}
            <div className="lg:col-span-5 flex justify-center">
              <motion.div
                initial={{ opacity: 0, scale: 0.94 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="relative w-60 sm:w-64"
              >
                {/* Layered shadow document behind */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 translate-x-3 translate-y-3 rounded-2xl bg-white/10 border border-white/15 rotate-3"
                />

                {/* Main .LPDF File Card */}
                <div className="relative rounded-2xl bg-gradient-to-b from-[#7C3AED] to-[#4C1D95] border border-white/25 p-6 shadow-2xl">
                  {/* Folded Corner */}
                  <div
                    aria-hidden="true"
                    className="absolute top-0 right-0 w-10 h-10 bg-white/15 rounded-bl-xl border-b border-l border-white/20"
                  />

                  <div className="flex items-center gap-3 mb-6">
                    <LivePdfMark size={42} />
                    <div>
                      <div className="text-xs uppercase tracking-wider text-[#DDD6FE] font-semibold">
                        LivePDF Format
                      </div>
                      <div className="text-sm font-bold text-white">Document Container</div>
                    </div>
                  </div>

                  {/* Stylized Document Lines */}
                  <div className="space-y-2 mb-6">
                    <div className="h-2 w-3/4 rounded-full bg-white/30" />
                    <div className="h-2 w-full rounded-full bg-white/20" />
                    <div className="h-2 w-5/6 rounded-full bg-white/20" />
                  </div>

                  <div className="rounded-xl bg-black/20 border border-white/15 px-4 py-3 flex items-center justify-between">
                    <span className="text-2xl font-extrabold tracking-tight text-white">
                      .LPDF
                    </span>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white/15 text-[#EDE9FE]">
                      Native
                    </span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
