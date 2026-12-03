'use client'

import { motion } from 'framer-motion'
import { PlusCircle, PenLine, Download } from 'lucide-react'

const STEPS = [
  {
    number: '01',
    title: 'Create',
    description: 'Start with a blank document or import an existing file.',
    icon: PlusCircle,
  },
  {
    number: '02',
    title: 'Edit',
    description: 'Write, format and organize your content using familiar editing tools.',
    icon: PenLine,
  },
  {
    number: '03',
    title: 'Save & Export',
    description: 'Save your work in the LivePDF format and export it in supported formats.',
    icon: Download,
  },
]

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 sm:py-24 px-4 sm:px-6 bg-[#FAF9FF]">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-16"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold mb-4">
            How It Works
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171329]">
            From blank page to finished document.
          </h2>
        </motion.div>

        <div className="relative">
          {/* Desktop horizontal connector line */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute top-11 left-[16%] right-[16%] h-px bg-gradient-to-r from-[#6D28D9]/20 via-[#8B5CF6]/50 to-[#6D28D9]/20"
          />

          {/* Mobile vertical connector line */}
          <div
            aria-hidden="true"
            className="md:hidden absolute top-10 bottom-10 left-8 w-px bg-gradient-to-b from-[#6D28D9]/25 via-[#8B5CF6]/50 to-[#6D28D9]/25"
          />

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-10">
            {STEPS.map((step, idx) => {
              const Icon = step.icon
              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.1 }}
                  className="relative flex md:flex-col items-start md:items-center md:text-center gap-5 md:gap-0 pl-2 md:pl-0"
                >
                  <div className="relative z-10 w-12 h-12 md:w-20 md:h-20 rounded-2xl bg-white border border-[#6D28D9]/20 shadow-md shadow-[#4C1D95]/10 flex items-center justify-center shrink-0 md:mb-6">
                    <div className="w-9 h-9 md:w-12 md:h-12 rounded-xl bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center">
                      <Icon className="w-5 h-5 md:w-6 md:h-6" />
                    </div>
                    <span className="absolute -top-2 -right-2 px-2 py-0.5 rounded-full bg-[#6D28D9] text-white text-[10px] font-bold shadow-sm">
                      {step.number}
                    </span>
                  </div>

                  <div className="bg-white md:bg-transparent border md:border-0 border-[#6D28D9]/10 rounded-2xl p-5 md:p-0 flex-1 shadow-sm md:shadow-none">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#6D28D9] mb-1">
                      Step {step.number}
                    </div>
                    <h3 className="text-lg font-bold text-[#171329] mb-2">{step.title}</h3>
                    <p className="text-sm text-[#77718A] leading-relaxed max-w-xs mx-auto">
                      {step.description}
                    </p>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
