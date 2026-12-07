'use client'

import { useEffect, useState } from 'react'
import { Download, X, Share } from 'lucide-react'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function PwaInstallBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isIos, setIsIos] = useState(false)
  const [visible, setVisible] = useState(false)
  const [installing, setInstalling] = useState(false)

  useEffect(() => {
    if (typeof window === 'undefined') return

    // Hide if already running as installed PWA
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true
    if (isStandalone) return

    // Respect dismissal for current session
    if (sessionStorage.getItem('lpdf_pwa_banner_dismissed') === '1') return

    const ua = window.navigator.userAgent.toLowerCase()
    const iosDevice = /iphone|ipad|ipod/.test(ua) && !(window as any).MSStream
    if (iosDevice) {
      setIsIos(true)
      setVisible(true)
      return
    }

    const onBeforeInstall = (e: Event) => {
      e.preventDefault()
      setDeferredPrompt(e as BeforeInstallPromptEvent)
      setVisible(true)
    }

    const onInstalled = () => {
      setVisible(false)
      setDeferredPrompt(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  const handleInstall = async () => {
    if (!deferredPrompt) return
    setInstalling(true)
    try {
      await deferredPrompt.prompt()
      const choice = await deferredPrompt.userChoice
      if (choice.outcome === 'accepted') {
        setVisible(false)
      }
      setDeferredPrompt(null)
    } finally {
      setInstalling(false)
    }
  }

  const handleDismiss = () => {
    sessionStorage.setItem('lpdf_pwa_banner_dismissed', '1')
    setVisible(false)
  }

  if (!visible) return null

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-24px)] max-w-md">
      <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-[#6D28D9]/20 shadow-xl shadow-[#4C1D95]/15 px-4 py-3 flex items-center gap-3">
        <img
          src="/logo.png"
          alt="LivePDF"
          className="w-10 h-10 object-contain rounded-xl shrink-0"
        />

        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-[#171329] truncate">
            Install LivePDF App
          </div>
          {isIos ? (
            <p className="text-xs text-[#77718A] leading-snug flex items-center gap-1 flex-wrap">
              Tap <Share className="w-3 h-3 inline text-[#6D28D9]" /> then{' '}
              <span className="font-semibold text-[#171329]">Add to Home Screen</span>
            </p>
          ) : (
            <p className="text-xs text-[#77718A] truncate">
              Open .lpdf &amp; PDF files anytime, even without login
            </p>
          )}
        </div>

        {!isIos && deferredPrompt && (
          <button
            type="button"
            onClick={handleInstall}
            disabled={installing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6D28D9] hover:bg-[#4C1D95] text-white text-xs font-semibold shadow-sm shadow-[#6D28D9]/25 transition-colors shrink-0 disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{installing ? 'Installing…' : 'Install'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Dismiss install banner"
          className="p-1.5 rounded-lg text-[#77718A] hover:text-[#171329] hover:bg-[#EDE9FE]/60 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  )
}
