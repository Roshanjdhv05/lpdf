import { extractPdfFromBuffer, type PdfImportResult } from './extractPdf'
import * as pdfjsLib from 'pdfjs-dist'

if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`
}

export interface ConvertedPdfResult {
  html: string
  pageCount: number
  title: string
  header?: { text: string; y: number }
  footer?: { text: string; y: number }
}

/**
 * Converts an uploaded PDF into LivePDF's pixel-perfect format.
 * First calls POST /api/import-pdf for high-fidelity server-side extraction
 * (including images, vector rects, fonts, colors, and headers/footers).
 * If running client-side or if offline, falls back to in-memory extraction.
 */
export async function convertPdfToLiveHtml(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<ConvertedPdfResult> {
  onProgress?.(1, 4)

  try {
    // 1. Try server-side POST /api/import-pdf
    const formData = new FormData()
    formData.append('file', file)

    onProgress?.(2, 4)
    const res = await fetch('/api/import-pdf', {
      method: 'POST',
      body: formData,
    })

    if (res.ok) {
      const data: Partial<PdfImportResult> & { html: string; mode?: string; pageCount?: number } = await res.json()
      onProgress?.(4, 4)
      return {
        html: data.html,
        pageCount: data.pageCount || data.pages?.length || 1,
        title: data.title || file.name.replace(/\.pdf$/i, '').trim(),
        header: data.header,
        footer: data.footer,
      }
    }
  } catch (err) {
    console.warn('Server-side PDF import failed, falling back to local extraction:', err)
  }

  // 2. Client-side fallback extraction
  onProgress?.(3, 4)
  const arrayBuffer = await file.arrayBuffer()
  const result = await extractPdfFromBuffer(arrayBuffer, file.name)
  onProgress?.(4, 4)

  return {
    html: result.html,
    pageCount: result.pages?.length || 1,
    title: result.title,
    header: result.header,
    footer: result.footer,
  }
}
