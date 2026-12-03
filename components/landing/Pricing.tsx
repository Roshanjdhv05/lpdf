'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { Check, Crown } from 'lucide-react'

export interface PricingPlan {
  id: string
  name: string
  price: string
  period?: string
  description: string
  features: string[]
  ctaLabel: string
  ctaHref: string
  highlighted?: boolean
  badge?: string
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: 'free',
    name: 'Free',
    price: '₹0',
    period: '/month',
    description: 'Everything you need to start writing and managing personal documents.',
    features: [
      'Basic document editing.',
      'Personal document workspace.',
      'Standard supported exports.',
    ],
    ctaLabel: 'Get Started',
    ctaHref: '/signup',
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '₹499',
    period: '/month',
    badge: 'Most Popular',
    description: 'Built for professionals working across rich, multi-page documents.',
    features: [
      'Advanced editing features.',
      'Increased document limits.',
      'Additional productivity features.',
    ],
    ctaLabel: 'Upgrade to Pro',
    ctaHref: '/signup?plan=pro',
    highlighted: true,
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 'Custom',
    period: ' pricing',
    description: 'Tailored workspace setup and dedicated assistance for teams.',
    features: [
      'Organization-level capabilities.',
      'Team support.',
    ],
    ctaLabel: 'Contact Sales',
    ctaHref: 'mailto:sales@livepdf.app?subject=LivePDF%20Enterprise%20Inquiry',
  },
]

export default function Pricing() {
  return (
    <section id="pricing" className="py-20 sm:py-24 px-4 sm:px-6 bg-white">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="text-center max-w-2xl mx-auto mb-14"
        >
          <span className="inline-flex items-center px-3 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-xs font-semibold mb-4">
            Simple Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#171329]">
            Simple plans. Powerful documents.
          </h2>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
          {PRICING_PLANS.map((plan, idx) => (
            <motion.div
              key={plan.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className={`relative rounded-2xl p-7 flex flex-col transition-all ${
                plan.highlighted
                  ? 'bg-[#FAF9FF] border-2 border-[#6D28D9] shadow-xl shadow-[#4C1D95]/10'
                  : 'bg-[#FAF9FF] border border-[#6D28D9]/15 shadow-sm'
              }`}
            >
              {plan.badge && (
                <div className="absolute -top-3.5 right-6 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#6D28D9] text-white text-xs font-semibold shadow-sm">
                  <Crown className="w-3.5 h-3.5" />
                  <span>{plan.badge}</span>
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-bold text-[#171329] mb-2">{plan.name}</h3>
                <div className="flex items-baseline gap-1 mb-3">
                  <span className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#171329]">
                    {plan.price}
                  </span>
                  {plan.period && (
                    <span className="text-sm font-medium text-[#77718A]">{plan.period}</span>
                  )}
                </div>
                <p className="text-sm text-[#77718A] leading-relaxed">{plan.description}</p>
              </div>

              <ul className="space-y-3 mb-8 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5 text-sm text-[#171329]">
                    <span className="w-5 h-5 rounded-full bg-[#EDE9FE] text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3 h-3" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Link
                href={plan.ctaHref}
                className={`w-full text-center px-5 py-3 rounded-xl text-sm font-semibold transition-all ${
                  plan.highlighted
                    ? 'bg-[#6D28D9] text-white hover:bg-[#4C1D95] shadow-md shadow-[#6D28D9]/25'
                    : 'bg-white text-[#171329] border border-[#6D28D9]/20 hover:border-[#6D28D9]/45 hover:bg-[#EDE9FE]/30'
                }`}
              >
                {plan.ctaLabel}
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
