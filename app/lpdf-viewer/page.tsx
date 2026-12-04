'use client'

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist'
import { paginateLpdfHtml, type PaginatedLpdfPage } from '@/lib/lpdf/paginateHtml'
import type { LPDFDocument, LPDFPage } from '@/types/lpdf'
import {
  Menu,
  ChevronLeft,
  ChevronRight,
  Search,
  ZoomIn,
  ZoomOut,
  Pencil,
  Highlighter,
  Eraser,
  Bookmark,
  Trash2,
  X,
  Upload,
  FileText,
  Columns2,
  Square,
  FolderOpen,
  ArrowLeft,
} from 'lucide-react'

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
}

type ToolMode = 'none' | 'pencil' | 'highlight' | 'eraser'
type ViewMode = 'single' | 'two'
type ZoomOption = number | 'fit-width' | 'fit-page'

interface Point {
  x: number // normalized [0..1] relative to page CSS width
  y: number // normalized [0..1] relative to page CSS height
}

interface AnnotationStroke {
  id: string
  page: number
  type: 'pencil' | 'highlight'
  color: string
  baseWidth: number
  points: Point[]
}

interface SearchMatch {
  id: string
  page: number
  str: string
  // normalized [0..1] bounding box in page viewport coordinates
  x: number
  y: number
  w: number
  h: number
}

interface PageSize {
  width: number
  height: number
}

const PENCIL_COLORS = [
  { label: 'Charcoal', value: '#1e293b' },
  { label: 'Violet', value: '#7C3AED' },
  { label: 'Crimson', value: '#dc2626' },
  { label: 'Cobalt', value: '#2563eb' },
  { label: 'Emerald', value: '#16a34a' },
]

const ZOOM_PRESETS: Array<{ label: string; value: ZoomOption }> = [
  { label: '35%', value: 0.35 },
  { label: '50%', value: 0.5 },
  { label: '75%', value: 0.75 },
  { label: '100%', value: 1 },
  { label: '125%', value: 1.25 },
  { label: '150%', value: 1.5 },
  { label: '200%', value: 2 },
  { label: 'Fit Width', value: 'fit-width' },
  { label: 'Fit Page', value: 'fit-page' },
]

function LivePdfBrandMark({ size = 30 }: { size?: number }) {
  return (
    <img
      src="/logo.png"
      alt="LivePDF"
      style={{ width: size, height: size }}
      className="object-contain shrink-0 rounded-lg"
    />
  )
}

function pointToSegmentDist(p: Point, a: Point, b: Point, w: number, h: number): number {
  const px = p.x * w
  const py = p.y * h
  const ax = a.x * w
  const ay = a.y * h
  const bx = b.x * w
  const by = b.y * h
  const dx = bx - ax
  const dy = by - ay
  const lenSq = dx * dx + dy * dy
  if (lenSq === 0) return Math.hypot(px - ax, py - ay)
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

function strokeHitTest(stroke: AnnotationStroke, pointer: Point, w: number, h: number, radiusPx = 14): boolean {
  if (stroke.points.length === 0) return false
  if (stroke.points.length === 1) {
    return Math.hypot((pointer.x - stroke.points[0].x) * w, (pointer.y - stroke.points[0].y) * h) <= radiusPx
  }
  for (let i = 0; i < stroke.points.length - 1; i++) {
    if (pointToSegmentDist(pointer, stroke.points[i], stroke.points[i + 1], w, h) <= radiusPx) {
      return true
    }
  }
  return false
}

/* ── Left Thumbnail Item ── */
function PageThumbnail({
  pdfDoc,
  pageNumber,
  active,
  onSelect,
}: {
  pdfDoc: PDFDocumentProxy
  pageNumber: number
  active: boolean
  onSelect: (p: number) => void
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    let cancelled = false
    let task: RenderTask | null = null

    async function renderThumb() {
      try {
        const page = await pdfDoc.getPage(pageNumber)
        if (cancelled) return
        const viewport = page.getViewport({ scale: 0.2 })
        const canvas = canvasRef.current
        if (!canvas) return
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.max(1, Math.floor(viewport.width * dpr))
        canvas.height = Math.max(1, Math.floor(viewport.height * dpr))
        canvas.style.width = `${Math.floor(viewport.width)}px`
        canvas.style.height = `${Math.floor(viewport.height)}px`
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        task = page.render({ canvasContext: ctx, viewport, canvas })
        await task.promise
      } catch {
        // Ignore cancellation errors
      }
    }

    renderThumb()
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [pdfDoc, pageNumber])

  return (
    <button
      type="button"
      onClick={() => onSelect(pageNumber)}
      className={`w-full flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all group ${
        active
          ? 'bg-[#7C3AED]/20 ring-2 ring-[#7C3AED] shadow-[0_0_14px_rgba(124,58,237,0.3)]'
          : 'hover:bg-[#EDE9FE]/50 ring-1 ring-white/10'
      }`}
    >
      <div className="bg-white rounded-md overflow-hidden shadow-md">
        <canvas ref={canvasRef} className="block max-w-full" />
      </div>
      <span
        className={`text-[11px] font-medium ${
          active ? 'text-[#C4B5FD]' : 'text-[#77718A] group-hover:text-[#171329]'
        }`}
      >
        Page {pageNumber}
      </span>
    </button>
  )
}

/* ── Single Rendered PDF Page + Annotation & Search Overlay ── */
function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  scale,
  tool,
  pencilColor,
  annotations,
  searchMatches,
  activeMatchId,
  onAddStroke,
  onEraseAtPoint,
}: {
  pdfDoc: PDFDocumentProxy
  pageNumber: number
  scale: number
  tool: ToolMode
  pencilColor: string
  annotations: AnnotationStroke[]
  searchMatches: SearchMatch[]
  activeMatchId: string | null
  onAddStroke: (stroke: AnnotationStroke) => void
  onEraseAtPoint: (page: number, point: Point, w: number, h: number) => void
}) {
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null)
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null)
  const [pageSize, setPageSize] = useState<PageSize>({ width: 612, height: 792 })
  const drawingStrokeRef = useRef<AnnotationStroke | null>(null)
  const isPointerDownRef = useRef(false)

  // Render PDF page whenever pageNumber or scale changes
  useEffect(() => {
    let cancelled = false
    let task: RenderTask | null = null

    async function renderPage() {
      try {
        const page = await pdfDoc.getPage(pageNumber)
        if (cancelled) return
        const viewport = page.getViewport({ scale })
        const cssW = Math.floor(viewport.width)
        const cssH = Math.floor(viewport.height)
        setPageSize({ width: cssW, height: cssH })

        const canvas = pdfCanvasRef.current
        const overlay = overlayCanvasRef.current
        if (!canvas || !overlay) return

        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        canvas.width = Math.max(1, Math.floor(cssW * dpr))
        canvas.height = Math.max(1, Math.floor(cssH * dpr))
        canvas.style.width = `${cssW}px`
        canvas.style.height = `${cssH}px`

        overlay.width = Math.max(1, Math.floor(cssW * dpr))
        overlay.height = Math.max(1, Math.floor(cssH * dpr))
        overlay.style.width = `${cssW}px`
        overlay.style.height = `${cssH}px`

        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.fillStyle = '#ffffff'
        ctx.fillRect(0, 0, cssW, cssH)

        task = page.render({ canvasContext: ctx, viewport, canvas })
        await task.promise
      } catch {
        // Ignore cancelled renders
      }
    }

    renderPage()
    return () => {
      cancelled = true
      task?.cancel()
    }
  }, [pdfDoc, pageNumber, scale])

  // Draw strokes & search highlights onto the overlay canvas
  const redrawOverlay = useCallback(
    (inProgressStroke?: AnnotationStroke | null) => {
      const overlay = overlayCanvasRef.current
      if (!overlay) return
      const ctx = overlay.getContext('2d')
      if (!ctx) return

      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = pageSize.width
      const h = pageSize.height

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)

      // 1. Search match highlights
      for (const match of searchMatches) {
        const isActive = match.id === activeMatchId
        ctx.save()
        ctx.fillStyle = isActive ? 'rgba(251, 146, 60, 0.45)' : 'rgba(250, 204, 21, 0.42)'
        ctx.fillRect(match.x * w, match.y * h, Math.max(4, match.w * w), Math.max(8, match.h * h))
        if (isActive) {
          ctx.strokeStyle = 'rgba(234, 88, 12, 0.95)'
          ctx.lineWidth = 1.5
          ctx.strokeRect(match.x * w, match.y * h, Math.max(4, match.w * w), Math.max(8, match.h * h))
        }
        ctx.restore()
      }

      // 2. Stored strokes + active stroke
      const allStrokes = inProgressStroke ? [...annotations, inProgressStroke] : annotations
      for (const stroke of allStrokes) {
        if (stroke.points.length === 0) continue
        ctx.save()
        ctx.strokeStyle = stroke.color
        ctx.lineWidth = stroke.baseWidth * (stroke.type === 'highlight' ? Math.max(0.7, scale) : 1)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(stroke.points[0].x * w, stroke.points[0].y * h)
        if (stroke.points.length === 1) {
          ctx.lineTo(stroke.points[0].x * w + 0.01, stroke.points[0].y * h + 0.01)
        } else {
          for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x * w, stroke.points[i].y * h)
          }
        }
        ctx.stroke()
        ctx.restore()
      }
    },
    [annotations, searchMatches, activeMatchId, pageSize.width, pageSize.height, scale]
  )

  useEffect(() => {
    redrawOverlay(drawingStrokeRef.current)
  }, [redrawOverlay])

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'none') return
    e.currentTarget.setPointerCapture(e.pointerId)
    isPointerDownRef.current = true
    const pt = getNormalizedPoint(e)

    if (tool === 'eraser') {
      onEraseAtPoint(pageNumber, pt, pageSize.width, pageSize.height)
      return
    }

    const newStroke: AnnotationStroke = {
      id: `${pageNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      page: pageNumber,
      type: tool === 'highlight' ? 'highlight' : 'pencil',
      color: tool === 'highlight' ? 'rgba(255, 235, 0, 0.35)' : pencilColor,
      baseWidth: tool === 'highlight' ? 16 : 2,
      points: [pt],
    }
    drawingStrokeRef.current = newStroke
    redrawOverlay(newStroke)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current || tool === 'none') return
    const pt = getNormalizedPoint(e)

    if (tool === 'eraser') {
      onEraseAtPoint(pageNumber, pt, pageSize.width, pageSize.height)
      return
    }

    if (drawingStrokeRef.current) {
      drawingStrokeRef.current.points.push(pt)
      redrawOverlay(drawingStrokeRef.current)
    }
  }

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return
    isPointerDownRef.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}

    if (drawingStrokeRef.current) {
      onAddStroke(drawingStrokeRef.current)
      drawingStrokeRef.current = null
    }
  }

  const cursorClass =
    tool === 'pencil'
      ? 'cursor-crosshair'
      : tool === 'highlight'
      ? 'cursor-text'
      : tool === 'eraser'
      ? 'cursor-cell'
      : 'cursor-default'

  return (
    <div
      className="relative bg-white shrink-0 transition-shadow"
      style={{
        width: pageSize.width,
        height: pageSize.height,
        boxShadow: '0 6px 28px rgba(23, 19, 41, 0.10)',
      }}
    >
      <canvas ref={pdfCanvasRef} className="block" />
      <canvas
        ref={overlayCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`absolute inset-0 touch-none ${cursorClass}`}
      />
    </div>
  )
}

/* ── HTML .lpdf Thumbnail Item ── */
function HtmlPageThumbnail({
  page,
  active,
  onSelect,
}: {
  page: PaginatedLpdfPage
  active: boolean
  onSelect: (p: number) => void
}) {
  const thumbW = 148
  const thumbScale = thumbW / page.width
  const thumbH = Math.round(page.height * thumbScale)

  return (
    <button
      type="button"
      onClick={() => onSelect(page.pageNumber)}
      className={`w-full flex flex-col items-center gap-1.5 p-2 rounded-xl transition-all group ${
        active
          ? 'bg-[#7C3AED]/20 ring-2 ring-[#7C3AED] shadow-[0_0_14px_rgba(124,58,237,0.3)]'
          : 'hover:bg-[#EDE9FE]/50 ring-1 ring-white/10'
      }`}
    >
      <div
        className="bg-white rounded-md overflow-hidden shadow-md relative text-left pointer-events-none"
        style={{ width: thumbW, height: thumbH }}
      >
        <div
          className={page.isRawPdfPage ? '' : 'lpdf-viewer-doc lpdf-page-frame'}
          style={{
            width: page.width,
            height: page.height,
            transform: `scale(${thumbScale})`,
            transformOrigin: 'top left',
          }}
          dangerouslySetInnerHTML={{ __html: page.html }}
        />
      </div>
      <span
        className={`text-[11px] font-medium ${
          active ? 'text-[#C4B5FD]' : 'text-[#77718A] group-hover:text-[#171329]'
        }`}
      >
        Page {page.pageNumber}
      </span>
    </button>
  )
}

/* ── Single HTML .lpdf Page Card + Annotation Canvas Overlay ── */
function HtmlPageCard({
  page,
  scale,
  tool,
  pencilColor,
  annotations,
  searchQuery,
  onAddStroke,
  onEraseAtPoint,
}: {
  page: PaginatedLpdfPage
  scale: number
  tool: ToolMode
  pencilColor: string
  annotations: AnnotationStroke[]
  searchQuery: string
  onAddStroke: (stroke: AnnotationStroke) => void
  onEraseAtPoint: (page: number, point: Point, w: number, h: number) => void
}) {
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null)
  const drawingStrokeRef = useRef<AnnotationStroke | null>(null)
  const isPointerDownRef = useRef(false)

  const cssW = Math.round(page.width * scale)
  const cssH = Math.round(page.height * scale)

  const highlightedHtml = useMemo(() => {
    const q = searchQuery.trim()
    if (!q) return page.html
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const re = new RegExp(`(${escaped})`, 'gi')
    return page.html.replace(/(<[^>]+>)|([^<]+)/g, (match, tag, text) => {
      if (tag) return tag
      return text.replace(re, '<mark class="bg-yellow-300 text-slate-900 rounded-sm px-0.5">$1</mark>')
    })
  }, [page.html, searchQuery])

  const redrawOverlay = useCallback(
    (inProgressStroke?: AnnotationStroke | null) => {
      const overlay = overlayCanvasRef.current
      if (!overlay) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      overlay.width = Math.max(1, Math.floor(cssW * dpr))
      overlay.height = Math.max(1, Math.floor(cssH * dpr))
      overlay.style.width = `${cssW}px`
      overlay.style.height = `${cssH}px`

      const ctx = overlay.getContext('2d')
      if (!ctx) return
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, cssW, cssH)

      const allStrokes = inProgressStroke ? [...annotations, inProgressStroke] : annotations
      for (const stroke of allStrokes) {
        if (stroke.points.length === 0) continue
        ctx.save()
        ctx.strokeStyle = stroke.color
        ctx.lineWidth = stroke.baseWidth * (stroke.type === 'highlight' ? Math.max(0.7, scale) : 1)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        ctx.beginPath()
        ctx.moveTo(stroke.points[0].x * cssW, stroke.points[0].y * cssH)
        if (stroke.points.length === 1) {
          ctx.lineTo(stroke.points[0].x * cssW + 0.01, stroke.points[0].y * cssH + 0.01)
        } else {
          for (let i = 1; i < stroke.points.length; i++) {
            ctx.lineTo(stroke.points[i].x * cssW, stroke.points[i].y * cssH)
          }
        }
        ctx.stroke()
        ctx.restore()
      }
    },
    [annotations, cssW, cssH, scale]
  )

  useEffect(() => {
    redrawOverlay(drawingStrokeRef.current)
  }, [redrawOverlay])

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width))),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height))),
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (tool === 'none') return
    e.currentTarget.setPointerCapture(e.pointerId)
    isPointerDownRef.current = true
    const pt = getNormalizedPoint(e)

    if (tool === 'eraser') {
      onEraseAtPoint(page.pageNumber, pt, cssW, cssH)
      return
    }

    const newStroke: AnnotationStroke = {
      id: `${page.pageNumber}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      page: page.pageNumber,
      type: tool === 'highlight' ? 'highlight' : 'pencil',
      color: tool === 'highlight' ? 'rgba(255, 235, 0, 0.35)' : pencilColor,
      baseWidth: tool === 'highlight' ? 16 : 2,
      points: [pt],
    }
    drawingStrokeRef.current = newStroke
    redrawOverlay(newStroke)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current || tool === 'none') return
    const pt = getNormalizedPoint(e)

    if (tool === 'eraser') {
      onEraseAtPoint(page.pageNumber, pt, cssW, cssH)
      return
    }

    if (drawingStrokeRef.current) {
      drawingStrokeRef.current.points.push(pt)
      redrawOverlay(drawingStrokeRef.current)
    }
  }

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return
    isPointerDownRef.current = false
    try {
      e.currentTarget.releasePointerCapture(e.pointerId)
    } catch {}

    if (drawingStrokeRef.current) {
      onAddStroke(drawingStrokeRef.current)
      drawingStrokeRef.current = null
    }
  }

  const cursorClass =
    tool === 'pencil'
      ? 'cursor-crosshair'
      : tool === 'highlight'
      ? 'cursor-text'
      : tool === 'eraser'
      ? 'cursor-cell'
      : 'cursor-default'

  return (
    <div
      className="relative bg-white shrink-0 overflow-hidden select-text"
      style={{
        width: cssW,
        height: cssH,
        boxShadow: '0 6px 28px rgba(23, 19, 41, 0.10)',
      }}
    >
      <div
        className={page.isRawPdfPage ? '' : 'lpdf-viewer-doc lpdf-page-frame'}
        style={{
          width: page.width,
          height: page.height,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        dangerouslySetInnerHTML={{ __html: highlightedHtml }}
      />
      <canvas
        ref={overlayCanvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`absolute inset-0 touch-none ${
          tool === 'none' ? 'pointer-events-none' : 'pointer-events-auto'
        } ${cursorClass}`}
      />
    </div>
  )
}

export default function LpdfViewerPage() {
  const pdfDocRef = useRef<PDFDocumentProxy | null>(null)
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null)
  const [lpdfDoc, setLpdfDoc] = useState<LPDFDocument | null>(null)
  const [fileMode, setFileMode] = useState<'pdf' | 'lpdf' | null>(null)
  const [htmlPages, setHtmlPages] = useState<PaginatedLpdfPage[]>([])

  const [fileName, setFileName] = useState('')
  const [totalPages, setTotalPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageInput, setPageInput] = useState('1')
  const [basePageSize, setBasePageSize] = useState<PageSize>({ width: 595, height: 842 })

  const [zoomOption, setZoomOption] = useState<ZoomOption>(1)
  const [computedScale, setComputedScale] = useState(1)
  const [viewMode, setViewMode] = useState<ViewMode>('single')

  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [annotationsOpen, setAnnotationsOpen] = useState(false)

  const [tool, setTool] = useState<ToolMode>('none')
  const [pencilColor, setPencilColor] = useState(PENCIL_COLORS[0].value)
  const [annotations, setAnnotations] = useState<AnnotationStroke[]>([])

  // Search state
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [matches, setMatches] = useState<SearchMatch[]>([])
  const [activeMatchIdx, setActiveMatchIdx] = useState(0)

  const [isDragging, setIsDragging] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasContainerRef = useRef<HTMLDivElement>(null)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Collapse thumbnail sidebar & auto-fit zoomed-out view on mobile by default
  useEffect(() => {
    if (window.innerWidth < 768) {
      setSidebarOpen(false)
      setZoomOption('fit-width')
    }
  }, [])

  // Sync page input when currentPage changes
  useEffect(() => {
    setPageInput(String(currentPage))
  }, [currentPage])

  // Compute effective zoom scale whenever zoomOption, viewMode, container, or basePageSize changes
  const updateEffectiveScale = useCallback(() => {
    if (typeof zoomOption === 'number') {
      setComputedScale(zoomOption)
      return
    }
    const el = canvasContainerRef.current
    if (!el) return
    const padding = el.clientWidth < 640 ? 20 : 48
    const availW = Math.max(200, el.clientWidth - padding)
    const availH = Math.max(200, el.clientHeight - padding)

    if (zoomOption === 'fit-width') {
      const targetW = viewMode === 'two' ? (availW - 24) / 2 : availW
      setComputedScale(Math.max(0.2, Math.min(3, targetW / basePageSize.width)))
    } else if (zoomOption === 'fit-page') {
      const targetW = viewMode === 'two' ? (availW - 24) / 2 : availW
      const scaleW = targetW / basePageSize.width
      const scaleH = availH / basePageSize.height
      setComputedScale(Math.max(0.2, Math.min(3, Math.min(scaleW, scaleH))))
    }
  }, [zoomOption, viewMode, basePageSize.width, basePageSize.height])

  useEffect(() => {
    updateEffectiveScale()
    const el = canvasContainerRef.current
    if (!el) return
    const ro = new ResizeObserver(updateEffectiveScale)
    ro.observe(el)
    return () => ro.disconnect()
  }, [updateEffectiveScale, sidebarOpen, annotationsOpen])

  // Load a dropped or selected PDF / .lpdf file
  const loadFile = useCallback(async (file: File) => {
    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext !== 'pdf' && ext !== 'lpdf') {
      setError('Unsupported file format. Please choose a .pdf or .lpdf file.')
      return
    }

    setError('')
    setIsLoading(true)

    try {
      if (ext === 'pdf') {
        const arrayBuffer = await file.arrayBuffer()
        pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs'
        const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer })
        const loadedDoc = await loadingTask.promise
        const firstPage = await loadedDoc.getPage(1)
        const vp = firstPage.getViewport({ scale: 1 })

        pdfDocRef.current = loadedDoc
        setPdfDoc(loadedDoc)
        setLpdfDoc(null)
        setFileMode('pdf')
        setHtmlPages([])
        setFileName(file.name)
        setTotalPages(loadedDoc.numPages)
        setCurrentPage(1)
        setBasePageSize({ width: vp.width, height: vp.height })
        setAnnotations([])
        setMatches([])
        setSearchQuery('')
        setSearchOpen(false)
      } else if (ext === 'lpdf') {
        const text = await file.text()
        let parsedDoc: LPDFDocument | null = null

        try {
          const json = JSON.parse(text)
          if (json && Array.isArray(json.pages)) {
            parsedDoc = json as LPDFDocument
          }
        } catch {
          // Legacy HTML .lpdf fallback
        }

        if (parsedDoc) {
          // Ensure any page whose HTML overflows A4 is split into separate pages
          const expandedPages: LPDFPage[] = []
          const expandedHtmlPages: PaginatedLpdfPage[] = []

          for (const p of parsedDoc.pages) {
            const subPages = await paginateLpdfHtml(p.content || '<p></p>')
            for (const sub of subPages) {
              const pageNum = expandedPages.length + 1
              expandedPages.push({
                id: `page-${pageNum}`,
                ...(p.header ? { header: p.header } : {}),
                ...(p.footer ? { footer: p.footer } : {}),
                content: sub.bodyHtml,
              })
              expandedHtmlPages.push({
                ...sub,
                pageNumber: pageNum,
              })
            }
          }

          const normalizedDoc: LPDFDocument = { ...parsedDoc, pages: expandedPages }

          pdfDocRef.current = null
          setPdfDoc(null)
          setLpdfDoc(normalizedDoc)
          setFileMode('lpdf')
          setHtmlPages(expandedHtmlPages)
          setFileName(file.name)
          setTotalPages(expandedPages.length)
          setCurrentPage(1)
          setBasePageSize({
            width: expandedHtmlPages[0]?.width || 794,
            height: expandedHtmlPages[0]?.height || 1123,
          })
          setAnnotations([])
          setMatches([])
          setSearchQuery('')
          setSearchOpen(false)
        } else {
          // Fallback for legacy HTML-based .lpdf files
          const paginated = await paginateLpdfHtml(text)
          const fallbackDoc: LPDFDocument = {
            version: '1.0',
            meta: {
              title: file.name.replace(/\.lpdf$/i, ''),
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
            pages: paginated.map((pg) => ({
              id: `page-${pg.pageNumber}`,
              content: pg.bodyHtml,
            })),
          }

          pdfDocRef.current = null
          setPdfDoc(null)
          setLpdfDoc(fallbackDoc)
          setFileMode('lpdf')
          setHtmlPages(paginated)
          setFileName(file.name)
          setTotalPages(paginated.length)
          setCurrentPage(1)
          setBasePageSize({
            width: paginated[0]?.width || 794,
            height: paginated[0]?.height || 1123,
          })
          setAnnotations([])
          setMatches([])
          setSearchQuery('')
          setSearchOpen(false)
        }
      }
    } catch (err: any) {
      console.error('LPDF Viewer load error:', err)
      setError(err?.message || 'Unable to open this file. It may be corrupted or encrypted.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  // Handle PWA OS file launch (double-clicking a .lpdf file opens it directly)
  useEffect(() => {
    if (typeof window === 'undefined' || !('launchQueue' in window)) return
    ;(window as any).launchQueue.setConsumer(
      async (launchParams: { files?: Array<{ getFile: () => Promise<File> }> }) => {
        if (!launchParams?.files || launchParams.files.length === 0) return
        try {
          const file = await launchParams.files[0].getFile()
          if (file) {
            await loadFile(file)
          }
        } catch (err) {
          console.error('PWA launchQueue error:', err)
        }
      }
    )
  }, [loadFile])

  // Search across all PDF or paginated .lpdf pages whenever searchQuery changes
  useEffect(() => {
    let cancelled = false

    async function runSearch() {
      const q = searchQuery.trim().toLowerCase()
      if (!q || (!pdfDoc && htmlPages.length === 0)) {
        setMatches([])
        setActiveMatchIdx(0)
        return
      }

      const found: SearchMatch[] = []

      if (pdfDoc) {
        for (let p = 1; p <= pdfDoc.numPages; p++) {
          if (cancelled) return
          const page = await pdfDoc.getPage(p)
          const viewport = page.getViewport({ scale: 1 })
          const content = await page.getTextContent()

          for (let idx = 0; idx < content.items.length; idx++) {
            const item: any = content.items[idx]
            if (!item || typeof item.str !== 'string') continue
            const strLower = item.str.toLowerCase()
            if (!strLower.includes(q)) continue

            const tx = pdfjsLib.Util.transform(viewport.transform, item.transform)
            const fontH = Math.hypot(tx[2], tx[3]) || (item.height || 12)
            const itemW = item.width || q.length * fontH * 0.55

            let startPos = 0
            while (true) {
              const matchAt = strLower.indexOf(q, startPos)
              if (matchAt === -1) break
              const ratioStart = item.str.length > 0 ? matchAt / item.str.length : 0
              const ratioLen = item.str.length > 0 ? q.length / item.str.length : 1

              const matchX = tx[4] + itemW * ratioStart
              const matchW = Math.max(8, itemW * ratioLen)
              const matchY = tx[5] - fontH

              found.push({
                id: `m-${p}-${idx}-${matchAt}`,
                page: p,
                str: item.str,
                x: Math.max(0, matchX / viewport.width),
                y: Math.max(0, matchY / viewport.height),
                w: Math.min(1, matchW / viewport.width),
                h: Math.min(1, (fontH * 1.2) / viewport.height),
              })

              startPos = matchAt + q.length
            }
          }
        }
      } else {
        for (const page of htmlPages) {
          const textLower = page.text.toLowerCase()
          let startPos = 0
          let idx = 0
          while (true) {
            const matchAt = textLower.indexOf(q, startPos)
            if (matchAt === -1) break
            found.push({
              id: `h-${page.pageNumber}-${idx++}`,
              page: page.pageNumber,
              str: q,
              x: 0,
              y: 0,
              w: 0,
              h: 0,
            })
            startPos = matchAt + q.length
          }
        }
      }

      if (!cancelled) {
        setMatches(found)
        setActiveMatchIdx(0)
        if (found.length > 0) {
          setCurrentPage(found[0].page)
        }
      }
    }

    const timer = setTimeout(runSearch, 180)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [searchQuery, pdfDoc, htmlPages])

  const jumpToMatch = useCallback(
    (nextIndex: number) => {
      if (matches.length === 0) return
      const wrapped = ((nextIndex % matches.length) + matches.length) % matches.length
      setActiveMatchIdx(wrapped)
      setCurrentPage(matches[wrapped].page)
    },
    [matches]
  )

  const stepSize = viewMode === 'two' ? 2 : 1

  const scrollToPage = useCallback((targetPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages || 1, targetPage))
    setCurrentPage(clamped)
    const container = canvasContainerRef.current
    if (!container) return
    const el = container.querySelector<HTMLElement>(`[data-page-num="${clamped}"]`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [totalPages])

  const goToPrevPage = useCallback(() => {
    scrollToPage(Math.max(1, currentPage - stepSize))
  }, [currentPage, stepSize, scrollToPage])

  const goToNextPage = useCallback(() => {
    scrollToPage(Math.min(totalPages || 1, currentPage + stepSize))
  }, [currentPage, stepSize, totalPages, scrollToPage])

  // Intercept Ctrl+Wheel / Cmd+Wheel on canvas to zoom document smoothly (like TipTapEditor)
  useEffect(() => {
    const el = canvasContainerRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      e.stopPropagation()
      const delta = e.deltaY > 0 ? -0.1 : 0.1
      setZoomOption(Math.max(0.5, Math.min(2.5, Math.round((computedScale + delta) * 100) / 100)))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [computedScale])

  // Track currentPage automatically as user scrolls through pages
  useEffect(() => {
    const container = canvasContainerRef.current
    if (!container || totalPages === 0) return

    const pageEls = Array.from(container.querySelectorAll<HTMLElement>('[data-page-num]'))
    if (pageEls.length === 0) return

    const observer = new IntersectionObserver(
      (entries) => {
        let bestPage: number | null = null
        let bestRatio = 0
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > bestRatio) {
            bestRatio = entry.intersectionRatio
            const num = parseInt(entry.target.getAttribute('data-page-num') || '', 10)
            if (!Number.isNaN(num)) bestPage = num
          }
        }
        if (bestPage !== null) {
          setCurrentPage(bestPage)
        }
      },
      { root: container, threshold: [0.15, 0.4, 0.7] }
    )

    pageEls.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [totalPages, fileMode, viewMode, computedScale])

  // Keyboard shortcuts: ArrowLeft, ArrowRight, Ctrl+F, Ctrl++/Ctrl+-/Ctrl+0, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!pdfDoc && htmlPages.length === 0) return

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
        e.preventDefault()
        setSearchOpen(true)
        setTimeout(() => searchInputRef.current?.focus(), 20)
        return
      }

      if ((e.ctrlKey || e.metaKey) && (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '0')) {
        e.preventDefault()
        if (e.key === '+' || e.key === '=') {
          setZoomOption(Math.max(0.5, Math.min(2.5, Math.round((computedScale + 0.1) * 100) / 100)))
        } else if (e.key === '-') {
          setZoomOption(Math.max(0.5, Math.min(2.5, Math.round((computedScale - 0.1) * 100) / 100)))
        } else if (e.key === '0') {
          setZoomOption(1)
        }
        return
      }

      if (e.key === 'Escape') {
        if (searchOpen) {
          setSearchOpen(false)
          setSearchQuery('')
          setMatches([])
        } else if (tool !== 'none') {
          setTool('none')
        }
        return
      }

      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goToPrevPage()
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        goToNextPage()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [pdfDoc, htmlPages.length, searchOpen, tool, goToPrevPage, goToNextPage])

  const handleAddStroke = useCallback((stroke: AnnotationStroke) => {
    setAnnotations((prev) => [...prev, stroke])
  }, [])

  const handleEraseAtPoint = useCallback((page: number, pt: Point, w: number, h: number) => {
    setAnnotations((prev) =>
      prev.filter((stroke) => stroke.page !== page || !strokeHitTest(stroke, pt, w, h, 14))
    )
  }, [])

  const handleDeleteAnnotation = useCallback((id: string) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id))
  }, [])

  const annotationsByPage = useMemo(() => {
    const map = new Map<number, AnnotationStroke[]>()
    for (const ann of annotations) {
      const list = map.get(ann.page) || []
      list.push(ann)
      map.set(ann.page, list)
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [annotations])

  const visiblePages = useMemo(() => {
    if (totalPages === 0) return []
    const pages = [currentPage]
    if (viewMode === 'two' && currentPage + 1 <= totalPages) {
      pages.push(currentPage + 1)
    }
    return pages
  }, [currentPage, viewMode, totalPages])

  const handlePageInputCommit = () => {
    const num = parseInt(pageInput, 10)
    if (!Number.isNaN(num) && totalPages > 0) {
      scrollToPage(num)
    } else {
      setPageInput(String(currentPage))
    }
  }

  const zoomStep = (delta: number) => {
    const next = Math.max(0.25, Math.min(2.5, Math.round((computedScale + delta) * 100) / 100))
    setZoomOption(next)
  }

  const activeMatchId = matches[activeMatchIdx]?.id ?? null

  /* ─────────────────────────────────────────────────────────────
     1. UPLOAD / OPEN SCREEN (shown before any file is loaded)
     ───────────────────────────────────────────────────────────── */
  if (!pdfDoc && htmlPages.length === 0) {
    return (
      <div className="min-h-screen w-full bg-[#FAF9FF] text-[#171329] flex flex-col relative overflow-hidden">
        {/* Soft lavender radial wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_55%_at_50%_15%,rgba(139,92,246,0.16),rgba(237,233,254,0.45)_45%,transparent_75%)]"
        />

        {/* Editorial Top Header */}
        <header className="relative z-10 h-16 px-5 sm:px-8 flex items-center justify-between border-b border-[#6D28D9]/10 bg-white/85 backdrop-blur-md">
          <Link href="/" className="flex items-center gap-2.5 group">
            <LivePdfBrandMark size={32} />
            <span className="font-bold text-lg tracking-tight text-[#171329] group-hover:text-[#6D28D9] transition-colors">
              LivePDF
            </span>
          </Link>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#4B455C] hover:text-[#6D28D9] px-3.5 py-2 rounded-xl hover:bg-[#EDE9FE]/50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </Link>
            <Link
              href="/dashboard/new"
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#6D28D9] hover:bg-[#4C1D95] shadow-sm shadow-[#6D28D9]/25 transition-all"
            >
              New Document
            </Link>
          </div>
        </header>

        {/* Centered Editorial Drop Card */}
        <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-10">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-[#6D28D9]/12 shadow-xl shadow-[#4C1D95]/8 p-7 sm:p-10">
            <div className="flex flex-col items-center text-center mb-7">
              <LivePdfBrandMark size={56} />
              <span className="mt-4 inline-flex items-center px-3 py-1 rounded-full bg-[#EDE9FE] text-[#4C1D95] text-[11px] font-semibold tracking-wide">
                Document Reader
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#171329] mt-3 mb-2">
                LPDF Viewer
              </h1>
              <p className="text-sm text-[#77718A] max-w-md leading-relaxed">
                Open, search, and annotate{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#EDE9FE] text-[#4C1D95] font-semibold text-xs">
                  .pdf
                </code>{' '}
                and{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#EDE9FE] text-[#4C1D95] font-semibold text-xs">
                  .lpdf
                </code>{' '}
                files directly in your browser.
              </p>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setIsDragging(false)
                const f = e.dataTransfer.files[0]
                if (f) loadFile(f)
              }}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click()
              }}
              className={`w-full rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer transition-all ${
                isDragging
                  ? 'border-[#6D28D9] bg-[#EDE9FE]/55 shadow-inner scale-[1.01]'
                  : 'border-[#6D28D9]/25 bg-[#FAF9FF] hover:border-[#6D28D9]/60 hover:bg-[#EDE9FE]/30'
              }`}
            >
              <div className="w-14 h-14 rounded-2xl bg-[#EDE9FE] border border-[#6D28D9]/20 text-[#6D28D9] flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Upload className="w-6 h-6" />
              </div>

              {isLoading ? (
                <p className="text-base font-semibold text-[#6D28D9]">Loading document…</p>
              ) : (
                <>
                  <p className="text-base font-semibold text-[#171329] mb-1.5">
                    Drop your PDF or .lpdf file here
                  </p>
                  <p className="text-xs text-[#77718A] mb-5">
                    Supports multi-page documents with instant rendering
                  </p>
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#6D28D9] hover:bg-[#4C1D95] text-white text-xs font-semibold shadow-sm shadow-[#6D28D9]/25 transition-colors">
                    <FolderOpen className="w-3.5 h-3.5" />
                    Browse Files
                  </span>
                </>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.lpdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) loadFile(f)
                  e.target.value = ''
                }}
              />
            </div>

            {error && (
              <div className="mt-4 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs sm:text-sm text-center">
                {error}
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-[#6D28D9]/10 grid grid-cols-3 gap-2 text-center">
              {[
                'Multi-page .lpdf & .pdf',
                'Ctrl+F Text Search',
                'Pencil & Highlighter',
              ].map((cap) => (
                <div
                  key={cap}
                  className="text-[11px] font-medium text-[#77718A] bg-[#FAF9FF] border border-[#6D28D9]/10 rounded-lg py-2 px-2"
                >
                  {cap}
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    )
  }

  /* ─────────────────────────────────────────────────────────────
     2. FULL-SCREEN LPDF VIEWER APP LAYOUT
     ───────────────────────────────────────────────────────────── */
  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[#FAF9FF] text-[#171329] select-none">
      {/* ── Fixed Top Toolbar (compact on mobile, 56px on desktop) ── */}
      <header className="h-11 sm:h-14 shrink-0 px-1.5 sm:px-5 flex items-center justify-between gap-1 sm:gap-2 bg-white/95 backdrop-blur-md border-b border-[#6D28D9]/10 shadow-xs z-30">
        {/* Left group */}
        <div className="flex items-center gap-1 sm:gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={() => setSidebarOpen((s) => !s)}
            title="Toggle page thumbnails"
            className={`p-1.5 sm:p-2 rounded-lg sm:rounded-xl transition-all ${
              sidebarOpen
                ? 'bg-[#6D28D9] text-white shadow-sm shadow-[#6D28D9]/25'
                : 'text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9]'
            }`}
          >
            <Menu className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <Link href="/" title="LivePDF Home" className="hidden sm:flex items-center">
            <LivePdfBrandMark size={28} />
          </Link>

          <div className="hidden sm:flex items-center gap-2 min-w-0 bg-[#FAF9FF] border border-[#6D28D9]/10 rounded-xl px-2.5 py-1">
            <span className="text-xs sm:text-sm font-semibold text-[#171329] truncate max-w-[110px] sm:max-w-[210px]">
              {fileName}
            </span>
            <span className="inline-flex px-1.5 py-0.5 rounded-md bg-[#EDE9FE] text-[#4C1D95] text-[10px] font-bold uppercase">
              {fileMode === 'lpdf' ? '.LPDF' : 'PDF'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Open another file"
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-lg sm:rounded-xl text-xs font-medium text-[#4B455C] hover:text-[#6D28D9] hover:bg-[#EDE9FE]/60 transition-colors inline-flex items-center gap-1.5"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Open</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.lpdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) loadFile(f)
              e.target.value = ''
            }}
          />
        </div>

        {/* Center group — Page Navigation */}
        <div className="flex items-center gap-0.5 sm:gap-1 bg-gray-100 border border-gray-200 rounded-lg px-1 sm:px-1.5 py-0.5 shrink-0">
          <button
            type="button"
            onClick={goToPrevPage}
            disabled={currentPage <= 1}
            title="Previous page (Left Arrow)"
            className="p-1 rounded-md text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9] disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          <div className="flex items-center gap-1 text-[11px] sm:text-xs">
            <input
              type="text"
              aria-label="Current page"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              onBlur={handlePageInputCommit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  handlePageInputCommit()
                  e.currentTarget.blur()
                }
              }}
              className="w-7 sm:w-9 h-5 sm:h-6 rounded bg-white border border-gray-200 text-center text-[11px] sm:text-xs font-semibold text-[#171329] focus:outline-none focus:border-[#7C3AED]"
            />
            <span className="text-[#77718A] pr-0.5 sm:pr-1">/ {totalPages}</span>
          </div>

          <button
            type="button"
            onClick={goToNextPage}
            disabled={currentPage >= totalPages}
            title="Next page (Right Arrow)"
            className="p-1 rounded-md text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9] disabled:opacity-35 disabled:pointer-events-none transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>

        {/* Right group — Tools + View */}
        <div className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto">
          {/* Search Toggle */}
          <button
            type="button"
            onClick={() => {
              setSearchOpen((prev) => {
                const next = !prev
                if (next) setTimeout(() => searchInputRef.current?.focus(), 20)
                return next
              })
            }}
            title="Search document (Ctrl+F)"
            className={`p-1.5 sm:p-2 rounded-lg transition-all shrink-0 ${
              searchOpen
                ? 'bg-[#7C3AED] text-white shadow-sm'
                : 'text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9]'
            }`}
          >
            <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Zoom Controls (compact on mobile too) */}
          <div className="flex items-center gap-0.5 bg-gray-100 border border-gray-200 rounded-lg px-0.5 sm:px-1 py-0.5 shrink-0">
            <button
              type="button"
              onClick={() => zoomStep(-0.1)}
              title="Zoom out"
              className="p-1 rounded text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9] transition-colors"
            >
              <ZoomOut className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>

            <select
              aria-label="Zoom level"
              value={typeof zoomOption === 'number' ? String(zoomOption) : zoomOption}
              onChange={(e) => {
                const v = e.target.value
                if (v === 'fit-width' || v === 'fit-page') setZoomOption(v)
                else setZoomOption(parseFloat(v))
              }}
              className="bg-transparent text-[10px] sm:text-xs font-medium text-[#171329] px-0.5 sm:px-1 py-0.5 focus:outline-none cursor-pointer max-w-[54px] sm:max-w-none"
            >
              {typeof zoomOption === 'number' &&
                !ZOOM_PRESETS.some((p) => p.value === zoomOption) && (
                  <option value={String(zoomOption)} className="bg-[#F3F1FA] text-[#171329]">
                    {Math.round(zoomOption * 100)}%
                  </option>
                )}
              {ZOOM_PRESETS.map((preset) => (
                <option
                  key={preset.label}
                  value={String(preset.value)}
                  className="bg-[#F3F1FA] text-[#171329]"
                >
                  {preset.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => zoomStep(0.1)}
              title="Zoom in"
              className="p-1 rounded text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9] transition-colors"
            >
              <ZoomIn className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
            </button>
          </div>

          {/* View Toggle: Single | Two Page */}
          <div className="hidden lg:flex items-center bg-gray-100 border border-gray-200 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setViewMode('single')}
              title="Single Page view"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all ${
                viewMode === 'single'
                  ? 'bg-[#7C3AED] text-white shadow-sm'
                  : 'text-[#4B455C] hover:text-[#171329]'
              }`}
            >
              <Square className="w-3 h-3" />
              <span>Single</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('two')}
              title="Two Page side-by-side view"
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-all ${
                viewMode === 'two'
                  ? 'bg-[#7C3AED] text-white shadow-sm'
                  : 'text-[#4B455C] hover:text-[#171329]'
              }`}
            >
              <Columns2 className="w-3 h-3" />
              <span>Two Page</span>
            </button>
          </div>

          <span className="hidden sm:inline-block w-px h-5 bg-gray-200 mx-0.5 shrink-0" />

          {/* Pencil Tool + Color Picker */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTool((t) => (t === 'pencil' ? 'none' : 'pencil'))}
              title="Pencil tool"
              className={`p-1.5 sm:p-2 rounded-lg transition-all ${
                tool === 'pencil'
                  ? 'bg-[#7C3AED] text-white shadow-sm'
                  : 'text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9]'
              }`}
            >
              <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>

            {tool === 'pencil' && (
              <div className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-gray-100 border border-gray-200 shrink-0">
                {PENCIL_COLORS.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    title={c.label}
                    onClick={() => setPencilColor(c.value)}
                    style={{ backgroundColor: c.value }}
                    className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full transition-transform ${
                      pencilColor === c.value ? 'ring-2 ring-[#6D28D9] scale-110' : 'opacity-75 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Highlighter Tool */}
          <button
            type="button"
            onClick={() => setTool((t) => (t === 'highlight' ? 'none' : 'highlight'))}
            title="Highlighter tool"
            className={`p-1.5 sm:p-2 rounded-lg transition-all shrink-0 ${
              tool === 'highlight'
                ? 'bg-[#7C3AED] text-white shadow-sm'
                : 'text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9]'
            }`}
          >
            <Highlighter className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Eraser Tool */}
          <button
            type="button"
            onClick={() => setTool((t) => (t === 'eraser' ? 'none' : 'eraser'))}
            title="Eraser tool"
            className={`p-1.5 sm:p-2 rounded-lg transition-all shrink-0 ${
              tool === 'eraser'
                ? 'bg-[#7C3AED] text-white shadow-sm'
                : 'text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9]'
            }`}
          >
            <Eraser className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>

          {/* Annotations Panel Toggle */}
          <button
            type="button"
            onClick={() => setAnnotationsOpen((o) => !o)}
            title="Toggle annotations panel"
            className={`relative p-1.5 sm:p-2 rounded-lg transition-all shrink-0 ${
              annotationsOpen
                ? 'bg-[#7C3AED] text-white shadow-sm'
                : 'text-[#4B455C] hover:bg-[#EDE9FE]/70 hover:text-[#6D28D9]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            {annotations.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 px-1 rounded-full bg-[#A855F7] text-[9px] font-bold flex items-center justify-center text-white">
                {annotations.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* ── Search Bar (below toolbar when active) ── */}
      {searchOpen && (
        <div className="shrink-0 px-4 py-2 bg-[#F3F1FA] border-b border-gray-200 flex items-center justify-center gap-2 z-20">
          <div className="flex items-center gap-2 w-full max-w-xl bg-white border border-gray-200 focus-within:border-[#7C3AED] rounded-lg px-3 py-1.5">
            <Search className="w-4 h-4 text-[#77718A] shrink-0" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  jumpToMatch(e.shiftKey ? activeMatchIdx - 1 : activeMatchIdx + 1)
                }
              }}
              placeholder="Search in document…"
              className="flex-1 bg-transparent text-xs sm:text-sm text-[#171329] placeholder:text-slate-500 focus:outline-none"
            />
            <span className="text-xs text-[#77718A] tabular-nums shrink-0">
              {matches.length > 0 ? `${activeMatchIdx + 1} of ${matches.length}` : '0 of 0'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => jumpToMatch(activeMatchIdx - 1)}
            disabled={matches.length === 0}
            title="Previous match"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#171329] disabled:opacity-35 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => jumpToMatch(activeMatchIdx + 1)}
            disabled={matches.length === 0}
            title="Next match"
            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#171329] disabled:opacity-35 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setSearchOpen(false)
              setSearchQuery('')
              setMatches([])
            }}
            title="Close search (Esc)"
            className="p-1.5 rounded-lg hover:bg-white/10 text-[#77718A] hover:text-[#171329] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ── Main 3-Pane Workspace ── */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {/* Left Thumbnail Sidebar (overlay drawer on mobile, static 200px on md+) */}
        {sidebarOpen && (
          <>
            <div
              className="md:hidden fixed inset-0 top-11 bg-black/25 z-30"
              onClick={() => setSidebarOpen(false)}
            />
            <aside className="fixed md:static inset-y-11 left-0 z-40 w-[200px] shrink-0 bg-[#F8F7FC] border-r border-gray-200 overflow-y-auto p-3 space-y-3 shadow-xl md:shadow-none">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#77718A] px-1">
              Thumbnails ({totalPages})
            </div>

            {pdfDoc ? (
              <div className="space-y-3">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <PageThumbnail
                    key={pageNum}
                    pdfDoc={pdfDoc}
                    pageNumber={pageNum}
                    active={visiblePages.includes(pageNum)}
                    onSelect={(p) => scrollToPage(p)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {htmlPages.map((pg) => (
                  <HtmlPageThumbnail
                    key={pg.pageNumber}
                    page={pg}
                    active={visiblePages.includes(pg.pageNumber)}
                    onSelect={(p) => scrollToPage(p)}
                  />
                ))}
              </div>
            )}
          </aside>
          </>
        )}

        {/* Center Scrollable PDF Canvas */}
        <main
          ref={canvasContainerRef}
          className="flex-1 min-w-0 overflow-auto bg-[#F3F2F8] p-2.5 sm:p-6 flex justify-center items-start"
        >
          {pdfDoc ? (
            <div
              className={
                viewMode === 'two'
                  ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 items-start justify-items-center'
                  : 'flex flex-col items-center gap-6'
              }
            >
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                <div key={pNum} data-page-num={pNum} className="scroll-mt-4">
                  <PdfPageCanvas
                    pdfDoc={pdfDoc}
                    pageNumber={pNum}
                    scale={computedScale}
                    tool={tool}
                    pencilColor={pencilColor}
                    annotations={annotations.filter((a) => a.page === pNum)}
                    searchMatches={matches.filter((m) => m.page === pNum)}
                    activeMatchId={activeMatchId}
                    onAddStroke={handleAddStroke}
                    onEraseAtPoint={handleEraseAtPoint}
                  />
                </div>
              ))}
            </div>
          ) : fileMode === 'lpdf' && lpdfDoc ? (
            <div
              className={`lpdf-pages-container ${
                viewMode === 'two'
                  ? 'grid grid-cols-1 xl:grid-cols-2 gap-6 items-start justify-items-center'
                  : 'flex flex-col items-center gap-6'
              }`}
            >
              {lpdfDoc.pages.map((page, idx) => {
                const pNum = idx + 1
                const cssW = Math.round(794 * computedScale)
                const cssH = Math.round(1123 * computedScale)
                return (
                  <div
                    key={page.id}
                    data-page-num={pNum}
                    className="lpdf-page relative bg-white shrink-0 overflow-hidden select-text scroll-mt-4"
                    style={{
                      width: cssW,
                      height: cssH,
                      boxShadow: '0 6px 28px rgba(23, 19, 41, 0.10)',
                    }}
                  >
                    <div
                      className="lpdf-viewer-doc lpdf-page-frame"
                      style={{
                        width: 794,
                        height: 1123,
                        transform: `scale(${computedScale})`,
                        transformOrigin: 'top left',
                      }}
                    >
                      {page.header && (
                        <div
                          className="page-header lpdf-doc-header"
                          dangerouslySetInnerHTML={{ __html: page.header }}
                        />
                      )}
                      <div
                        className="page-body lpdf-doc-body"
                        dangerouslySetInnerHTML={{ __html: page.content }}
                      />
                      {page.footer && (
                        <div
                          className="page-footer lpdf-doc-footer"
                          dangerouslySetInnerHTML={{ __html: page.footer }}
                        />
                      )}
                      <div className="lpdf-doc-pagenum">{pNum}</div>
                    </div>
                  </div>
                )
              })}
            </div>
          ) : null}
          <style
            dangerouslySetInnerHTML={{
              __html: `
                .lpdf-viewer-doc { font-family: Calibri, 'Segoe UI', Arial, sans-serif; font-size: 11pt; line-height: 1.5; color: #111827; box-sizing: border-box; }
                .lpdf-page-frame { padding: 96px; position: relative; background: #fff; }
                .lpdf-doc-header { position: absolute; top: 32px; left: 96px; right: 96px; font-size: 9pt; color: #64748b; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
                .lpdf-doc-footer { position: absolute; bottom: 48px; left: 96px; right: 96px; font-size: 9pt; color: #64748b; border-top: 1px solid #e2e8f0; padding-top: 4px; }
                .lpdf-doc-pagenum { position: absolute; bottom: 26px; left: 96px; right: 96px; text-align: center; font-size: 9pt; color: #94a3b8; }
                .lpdf-pdf-page { position: relative; background: #fff; overflow: hidden; }
                .lpdf-pdf-span { position: absolute; white-space: pre-wrap; user-select: text; }
                .lpdf-pdf-img { position: absolute; pointer-events: none; }
                .lpdf-pdf-rect { position: absolute; pointer-events: none; }
                .lpdf-viewer-doc h1 { font-size: 20pt; font-weight: 700; color: #1f3864; margin: 0 0 8pt; line-height: 1.15; }
                .lpdf-viewer-doc h2 { font-size: 15pt; font-weight: 700; color: #2b579a; margin: 12pt 0 4pt; }
                .lpdf-viewer-doc h3 { font-size: 12pt; font-weight: 700; color: #374151; margin: 8pt 0 3pt; }
                .lpdf-viewer-doc p { margin: 0 0 8pt; }
                .lpdf-viewer-doc ul, .lpdf-viewer-doc ol { margin: 4pt 0 8pt 20pt; list-style: revert; }
                .lpdf-viewer-doc li { margin-bottom: 2pt; }
                .lpdf-viewer-doc table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
                .lpdf-viewer-doc th, .lpdf-viewer-doc td { border: 1px solid #cbd5e1; padding: 6px 8px; }
                .lpdf-viewer-doc img { max-width: 100%; }
              `,
            }}
          />
        </main>

        {/* Right Annotations Panel (~260px) */}
        {annotationsOpen && (
          <aside className="w-[260px] shrink-0 bg-[#F8F7FC] border-l border-gray-200 flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#4B455C]">
                Annotations ({annotations.length})
              </span>
              <button
                type="button"
                onClick={() => setAnnotationsOpen(false)}
                className="p-1 rounded hover:bg-white/10 text-[#77718A] hover:text-[#171329]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {annotationsByPage.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-4 text-[#77718A]">
                  <Bookmark className="w-7 h-7 text-[#7C3AED]/60 mb-2.5" />
                  <p className="text-xs leading-relaxed">
                    No annotations yet. Use the pencil or highlighter to annotate.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {annotationsByPage.map(([pageNum, list]) => (
                    <div key={pageNum} className="space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#C4B5FD] px-1">
                        Page {pageNum}
                      </div>
                      {list.map((ann) => (
                        <div
                          key={ann.id}
                          className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-white hover:bg-[#EDE9FE]/50 border border-gray-200 transition-colors"
                        >
                          <button
                            type="button"
                            onClick={() => setCurrentPage(ann.page)}
                            className="flex items-center gap-2 text-left min-w-0 flex-1"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor:
                                  ann.type === 'highlight' ? '#facc15' : ann.color,
                              }}
                            />
                            <span className="text-xs text-[#171329] truncate">
                              Page {ann.page} — {ann.type === 'highlight' ? 'Highlight' : 'Pencil'}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteAnnotation(ann.id)}
                            title="Delete annotation"
                            className="p-1 rounded hover:bg-red-500/20 text-[#77718A] hover:text-red-300 transition-colors shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}
