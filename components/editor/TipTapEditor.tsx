'use client'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableHeader from '@tiptap/extension-table-header'
import TableCell from '@tiptap/extension-table-cell'
import Image from '@tiptap/extension-image'
import Link from '@tiptap/extension-link'
import Placeholder from '@tiptap/extension-placeholder'
import TextAlign from '@tiptap/extension-text-align'
import Underline from '@tiptap/extension-underline'
import TextStyle from '@tiptap/extension-text-style'
import { Color } from '@tiptap/extension-color'
import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'
import { Decoration, DecorationSet } from '@tiptap/pm/view'
import { useEffect, forwardRef, useImperativeHandle, useState, useRef, useCallback } from 'react'
import { useEditorStore, type PageElement } from '@/store/editorStore'
import { SmartPaste } from '@/lib/smartPaste'
import type { PdfPageData, PdfElement } from '@/lib/pdf/extractPdf'
import {
  FontFamily,
  FontSize,
  RichTextEffects,
  Highlight,
  Subscript,
  Superscript,
  BlockStyle,
} from '@/lib/tiptap/richExtensions'
import type { Editor } from '@tiptap/react'

/* ─── Microsoft Word A4 constants at 96dpi ─── */
// At 96 dpi: 210mm = 793.7px, 297mm = 1122.5px
const PAGE_W    = 794   // 210mm
const PAGE_H    = 1123  // 297mm
const MARGIN_T  = 96    // 25.4mm top margin
const MARGIN_B  = 96    // 25.4mm bottom margin
const MARGIN_L  = 96    // 25.4mm left margin
const MARGIN_R  = 96    // 25.4mm right margin
const BODY_W    = PAGE_W - MARGIN_L - MARGIN_R   // 602px text width
const HEADER_H  = 48    // header zone height
const FOOTER_H  = 48    // footer zone height
const PAGE_GAP  = 20    // px gap between pages
// BODY_BOTTOM_PAD: conservative guard so paginator fires before any line's
// bottom margin bleeds into the footer zone
const BODY_BOTTOM_PAD  = 20    // px safety margin at body bottom
const BODY_H_TOTAL     = PAGE_H - MARGIN_T - MARGIN_B  // 931px usable body height
const BODY_H           = BODY_H_TOTAL - BODY_BOTTOM_PAD // effective trigger height

/* ─── PageBreak Extension: injects non-editable spacer widgets ─── */
interface PageBreakSpec {
  pos: number
  height: number
}
const pageBreakPluginKey = new PluginKey<DecorationSet>('pageBreak')

const PageBreakExtension = Extension.create({
  name: 'pageBreak',
  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: pageBreakPluginKey,
        state: {
          init() {
            return DecorationSet.empty
          },
          apply(tr, oldSet) {
            const breaks = tr.getMeta(pageBreakPluginKey) as PageBreakSpec[] | undefined
            if (breaks) {
              const decos = breaks.map(({ pos, height }) =>
                Decoration.widget(
                  pos,
                  () => {
                    const el = document.createElement('span')
                    el.className = 'pm-page-break'
                    el.contentEditable = 'false'
                    el.style.display = 'block'
                    el.style.height = `${height}px`
                    el.style.width = '100%'
                    el.style.pointerEvents = 'none'
                    el.style.userSelect = 'none'
                    return el
                  },
                  { side: -1, key: `pb-${pos}-${height}` }
                )
              )
              return DecorationSet.create(tr.doc, decos)
            }
            if (tr.docChanged) {
              return oldSet.map(tr.mapping, tr.doc)
            }
            return oldSet
          },
        },
        props: {
          decorations(state) {
            return pageBreakPluginKey.getState(state)
          },
        },
      }),
    ]
  },
})

/* ─── PreserveStyles Extension: retains inline styles on paragraphs, headings, text styles, and images ─── */
const PreserveStyles = Extension.create({
  name: 'preserveStyles',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading', 'textStyle', 'image'],
        attributes: {
          style: {
            default: null,
            parseHTML: (el) => el.getAttribute('style'),
            renderHTML: (attrs) => (attrs.style ? { style: attrs.style } : {}),
          },
          width: {
            default: null,
            parseHTML: (el) => el.getAttribute('width'),
            renderHTML: (attrs) => (attrs.width ? { width: attrs.width } : {}),
          },
          height: {
            default: null,
            parseHTML: (el) => el.getAttribute('height'),
            renderHTML: (attrs) => (attrs.height ? { height: attrs.height } : {}),
          },
        },
      },
    ]
  },
})

/* ─── WordParagraph Extension: Word-style paragraph spacing & indentation ─── */
const WordParagraph = Extension.create({
  name: 'wordParagraph',
  addGlobalAttributes() {
    return [
      {
        types: ['paragraph'],
        attributes: {
          spaceBefore: {
            default: 0,
            parseHTML: (el) => {
              const val = parseFloat(el.style.marginTop)
              return Number.isNaN(val) ? 0 : val
            },
            renderHTML: (attrs) =>
              attrs.spaceBefore ? { style: `margin-top:${attrs.spaceBefore}pt` } : {},
          },
          spaceAfter: {
            default: 8,
            parseHTML: (el) => {
              const val = parseFloat(el.style.marginBottom)
              return Number.isNaN(val) ? 8 : val
            },
            renderHTML: (attrs) => ({
              style: `margin-bottom:${attrs.spaceAfter ?? 8}pt`,
            }),
          },
          lineHeight: {
            default: '1.0791',
            parseHTML: (el) => el.style.lineHeight || '1.0791',
            renderHTML: (attrs) => ({
              style: `line-height:${attrs.lineHeight || '1.0791'}`,
            }),
          },
          indent: {
            default: 0,
            parseHTML: (el) => {
              const val = parseFloat(el.style.marginLeft)
              return Number.isNaN(val) ? 0 : val
            },
            renderHTML: (attrs) =>
              attrs.indent ? { style: `margin-left:${attrs.indent}pt` } : {},
          },
        },
      },
    ]
  },
})

/* ─── Types ─── */
interface Props {
  zoom: number
  onZoomChange?: (z: number) => void
  onEditorReady?: (editor: Editor) => void
  onHeaderChange?: (text: string) => void
  onFooterChange?: (text: string) => void
  headerText?: string
  footerText?: string
}

/* ─────────────────────────────────────────────
   HeaderFooterZone — fixed cursor, ref-based
   ───────────────────────────────────────────── */
function HeaderFooterZone({
  type, value, active, onActivate, onDeactivate, onChange,
}: {
  type: 'header' | 'footer'
  value: string; active: boolean
  onActivate: () => void; onDeactivate: () => void
  onChange: (v: string) => void
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const editRef = useRef<HTMLDivElement>(null)
  const isHeader = type === 'header'

  /* Close on outside click */
  useEffect(() => {
    if (!active) return
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) onDeactivate()
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [active, onDeactivate])

  /* Populate content only when zone first becomes active — avoids cursor reset */
  useEffect(() => {
    if (!active || !editRef.current) return
    if (editRef.current.innerText !== value) {
      editRef.current.innerText = value
    }
    // Move cursor to end
    const range = document.createRange()
    const sel = window.getSelection()
    range.selectNodeContents(editRef.current)
    range.collapse(false)
    sel?.removeAllRanges()
    sel?.addRange(range)
  }, [active]) // intentionally NOT listing `value` — only run on activate

  return (
    <div
      ref={wrapRef}
      onDoubleClick={onActivate}
      style={{
        height: '100%', // fill the parent wrapper completely
        display: 'flex', flexDirection: 'column', justifyContent: 'center',
        borderBottom: isHeader ? (active ? '2px dashed #6D28D9' : '1px dashed #c8c8c8') : undefined,
        borderTop:  !isHeader ? (active ? '2px dashed #6D28D9' : '1px dashed #c8c8c8') : undefined,
        position: 'relative', cursor: active ? 'text' : 'default',
        boxSizing: 'border-box',
      }}
    >
      {active ? (
        <>
          {/* Zone label */}
          <div style={{
            position: 'absolute',
            [isHeader ? 'top' : 'bottom']: -1,
            left: 0,
            background: '#6D28D9', color: '#fff',
            fontSize: 9, fontWeight: 700, padding: '1px 7px',
            borderRadius: isHeader ? '0 0 4px 0' : '4px 0 0 0',
            letterSpacing: 0.6, zIndex: 2,
          }}>
            {isHeader ? 'HEADER' : 'FOOTER'}
          </div>
          {/* Editable text — ref-based to prevent reversed cursor */}
          <div
            ref={editRef}
            contentEditable
            suppressContentEditableWarning
            onInput={e => onChange((e.target as HTMLDivElement).innerText)}
            style={{
              outline: 'none', flex: 1, padding: '2px 0',
              fontSize: 9.5, color: '#444',
              fontFamily: 'Calibri, Arial, sans-serif',
              direction: 'ltr', unicodeBidi: 'plaintext',
            }}
          />
          {/* Close toolbar */}
          <button
            onMouseDown={e => { e.preventDefault(); onDeactivate() }}
            style={{
              position: 'absolute', [isHeader ? 'top' : 'bottom']: 2, right: 0,
              background: '#6D28D9', color: '#fff', border: 'none',
              borderRadius: 3, fontSize: 9, fontWeight: 700,
              padding: '2px 8px', cursor: 'pointer',
            }}
          >
            Close {isHeader ? 'Header' : 'Footer'} ×
          </button>
        </>
      ) : (
        <div style={{
          fontSize: 9.5, color: value ? '#555' : '#c0c0c0',
          fontStyle: value ? 'normal' : 'italic',
          textAlign: 'center', userSelect: 'none',
        }}>
          {value || `Double-click to edit ${isHeader ? 'header' : 'footer'}`}
        </div>
      )}
    </div>
  )
}

/* ── Helper: parse structured PDF data from document content ── */
function parsePdfPagesFromContent(rawHtml: string): { pages: PdfPageData[]; header?: { text: string; y: number }; footer?: { text: string; y: number } } | null {
  if (!rawHtml || typeof window === 'undefined') return null
  const isPdf = rawHtml.includes('data-lpdf-source="pdf"') || rawHtml.includes('lpdf-pdf-pages') || rawHtml.includes('data-pdf-payload')
  if (!isPdf) return null

  try {
    const parser = new DOMParser()
    const parsedDoc = parser.parseFromString(rawHtml, 'text/html')
    const container = parsedDoc.querySelector('.lpdf-pdf-pages')
    const payloadAttr = container?.getAttribute('data-pdf-payload')
    if (payloadAttr) {
      try {
        const parsed = JSON.parse(payloadAttr)
        if (parsed.pages && Array.isArray(parsed.pages) && parsed.pages.length > 0) {
          return { pages: parsed.pages, header: parsed.header, footer: parsed.footer }
        }
      } catch {}
    }

    const pageEls = Array.from(parsedDoc.querySelectorAll('.lpdf-pdf-page'))
    if (pageEls.length > 0) {
      const pages: PdfPageData[] = pageEls.map((pageEl, idx) => {
        const style = pageEl.getAttribute('style') || ''
        const wMatch = style.match(/width:\s*([\d.]+)px/i)
        const hMatch = style.match(/height:\s*([\d.]+)px/i)
        const width = wMatch ? parseFloat(wMatch[1]) : PAGE_W
        const height = hMatch ? parseFloat(hMatch[1]) : PAGE_H

        const elements: PdfElement[] = []

        pageEl.querySelectorAll('.lpdf-pdf-rect').forEach((r) => {
          const s = r.getAttribute('style') || ''
          const l = s.match(/left:\s*([-\d.]+)px/i)
          const t = s.match(/top:\s*([-\d.]+)px/i)
          const w = s.match(/width:\s*([-\d.]+)px/i)
          const h = s.match(/height:\s*([-\d.]+)px/i)
          const bg = s.match(/background:\s*([^;]+)/i)
          const b = s.match(/border:[^;]*?solid\s*([^;]+)/i)
          elements.push({
            type: 'rect',
            x: l ? parseFloat(l[1]) : 0,
            y: t ? parseFloat(t[1]) : 0,
            w: w ? parseFloat(w[1]) : 100,
            h: h ? parseFloat(h[1]) : 10,
            fill: bg ? bg[1].trim() : undefined,
            stroke: b ? b[1].trim() : undefined,
          })
        })

        pageEl.querySelectorAll('.lpdf-pdf-img').forEach((img) => {
          const s = img.getAttribute('style') || ''
          const l = s.match(/left:\s*([-\d.]+)px/i)
          const t = s.match(/top:\s*([-\d.]+)px/i)
          const w = s.match(/width:\s*([-\d.]+)px/i)
          const h = s.match(/height:\s*([-\d.]+)px/i)
          const src = img.getAttribute('src') || ''
          elements.push({
            type: 'image',
            x: l ? parseFloat(l[1]) : 0,
            y: t ? parseFloat(t[1]) : 0,
            w: w ? parseFloat(w[1]) : 100,
            h: h ? parseFloat(h[1]) : 100,
            src,
          })
        })

        pageEl.querySelectorAll('.lpdf-pdf-span').forEach((span) => {
          const s = span.getAttribute('style') || ''
          const l = s.match(/left:\s*([-\d.]+)px/i)
          const t = s.match(/top:\s*([-\d.]+)px/i)
          const w = s.match(/width:\s*([-\d.]+)px/i)
          const h = s.match(/height:\s*([-\d.]+)px/i)
          const fs = s.match(/font-size:\s*([-\d.]+)px/i)
          const fw = s.match(/font-weight:\s*([^;]+)/i)
          const ff = s.match(/font-family:\s*([^;]+)/i)
          const col = s.match(/color:\s*([^;]+)/i)
          const fst = s.match(/font-style:\s*([^;]+)/i)

          elements.push({
            type: 'text',
            x: l ? parseFloat(l[1]) : 0,
            y: t ? parseFloat(t[1]) : 0,
            w: w ? parseFloat(w[1]) : 100,
            h: h ? parseFloat(h[1]) : 16,
            text: span.textContent || '',
            fontFamily: ff ? ff[1].trim() : 'Arial, sans-serif',
            fontSize: fs ? parseFloat(fs[1]) : 12,
            fontWeight: fw ? fw[1].trim() : 'normal',
            fontStyle: fst ? fst[1].trim() : undefined,
            color: col ? col[1].trim() : '#000',
          })
        })

        return {
          pageNumber: idx + 1,
          width,
          height,
          elements,
        }
      })
      return { pages }
    }
  } catch {}
  return null
}

/* ── Helper: convert absolute-positioned page elements to styled TipTap semantic HTML ── */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

export function elementsToTipTapHTML(elements: PageElement[]): string {
  // Sort elements top-to-bottom, left-to-right
  const sorted = [...elements].sort((a, b) => a.y - b.y || a.x - b.x)

  return sorted
    .map((el) => {
      if (el.type === 'text') {
        const text = el.text ? el.text.trim() : ''
        if (!text) return ''

        const style = [
          el.fontFamily ? `font-family: ${el.fontFamily}` : '',
          el.fontSize ? `font-size: ${el.fontSize}pt` : '',
          el.color ? `color: ${el.color}` : '',
          el.fontWeight ? `font-weight: ${el.fontWeight}` : '',
          el.fontStyle ? `font-style: ${el.fontStyle}` : '',
          el.lineHeight ? `line-height: ${el.lineHeight}` : '',
          el.letterSpacing ? `letter-spacing: ${el.letterSpacing}px` : '',
          el.textAlign ? `text-align: ${el.textAlign}` : '',
        ]
          .filter(Boolean)
          .join('; ')

        return `<p style="${style}">${escapeHtml(el.text)}</p>`
      }
      if (el.type === 'image') {
        return `<p><img src="${el.src}" style="width:${el.w}px; height:${el.h}px;" /></p>`
      }
      return ''
    })
    .filter(Boolean)
    .join('')
}

/* ─────────────────────────────────────────────
   MAIN COMPONENT
   ───────────────────────────────────────────── */
const TipTapEditor = forwardRef<{ editor: Editor | null }, Props>(
  function TipTapEditor({
    zoom,
    onZoomChange,
    onEditorReady,
    onHeaderChange, onFooterChange,
    headerText: externalHeader = '',
    footerText:  externalFooter = '',
  }, ref) {
    const { doc, updateContent } = useEditorStore()

    const [headerText, setHeaderText] = useState(externalHeader)
    const [footerText, setFooterText] = useState(externalFooter)
    const [activeZone, setActiveZone] = useState<'header' | 'footer' | null>(null)
    const [pageCount, setPageCount] = useState(1)

    useEffect(() => {
      if (doc?.content) {
        const parsed = parsePdfPagesFromContent(doc.content)
        if (parsed?.header?.text && !headerText) {
          setHeaderText(parsed.header.text)
          onHeaderChange?.(parsed.header.text)
        }
        if (parsed?.footer?.text && !footerText) {
          setFooterText(parsed.footer.text)
          onFooterChange?.(parsed.footer.text)
        }
      }
    }, [doc?.id, doc?.content])

    const paperRef = useRef<HTMLDivElement>(null)   // pages container
    const scrollRef = useRef<HTMLDivElement>(null)  // outer scroll container
    const lastBreaksRef = useRef<string>('')        // serialized breaks to avoid redundant dispatches
    const zoomRef = useRef(zoom)
    zoomRef.current = zoom

    /* ── Intercept Ctrl+Wheel to zoom only the canvas (not the browser) ── */
    useEffect(() => {
      const el = scrollRef.current
      if (!el || !onZoomChange) return
      const handler = (e: WheelEvent) => {
        if (!e.ctrlKey) return
        e.preventDefault()
        e.stopPropagation()
        // deltaY > 0 → scroll down → zoom out; < 0 → zoom in
        const delta = e.deltaY > 0 ? -10 : 10
        onZoomChange(Math.min(200, Math.max(50, zoom + delta)))
      }
      // { passive: false } required so preventDefault() works
      el.addEventListener('wheel', handler, { passive: false })
      return () => el.removeEventListener('wheel', handler)
    }, [zoom, onZoomChange])

    function handleHeaderChange(v: string) { setHeaderText(v); onHeaderChange?.(v) }
    function handleFooterChange(v: string) { setFooterText(v); onFooterChange?.(v) }

    /* ── Normalize legacy overlay-style converted PDFs into clean semantic HTML ── */
    const normalizeLegacyContent = useCallback((rawHtml: string): string => {
      if (!rawHtml) return ''
      const hasLegacyOverlay =
        rawHtml.includes('data-lpdf-source="pdf"') ||
        rawHtml.includes('lpdf-pdf-pages') ||
        rawHtml.includes('lpdf-pdf-span')
      const hasClickPlaceholder = rawHtml.includes('Click to edit text')

      if (typeof window === 'undefined' || (!hasLegacyOverlay && !hasClickPlaceholder)) {
        return rawHtml
      }

      if (!hasLegacyOverlay && hasClickPlaceholder) {
        return rawHtml.replace(/\s*x?Click to edit text/gi, '')
      }

      try {
        const parser = new DOMParser()
        const parsed = parser.parseFromString(rawHtml, 'text/html')
        const spans = Array.from(parsed.querySelectorAll('.lpdf-pdf-span'))
        const blocks: string[] = []

        if (spans.length > 0) {
          for (const span of spans) {
            const text = (span.textContent || '')
              .replace(/x?Click to edit text/gi, '')
              .trim()
            if (!text) continue
            const style = span.getAttribute('style') || ''
            const fsMatch = style.match(/font-size:\s*([\d.]+)/i)
            const fs = fsMatch ? parseFloat(fsMatch[1]) : 11
            const escaped = text
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
            if (fs >= 20) blocks.push(`<h1>${escaped}</h1>`)
            else if (fs >= 15) blocks.push(`<h2>${escaped}</h2>`)
            else if (fs >= 13) blocks.push(`<h3>${escaped}</h3>`)
            else blocks.push(`<p>${escaped}</p>`)
          }
        } else {
          // Fallback: strip any legacy placeholder text or background images
          parsed.querySelectorAll('img').forEach(img => {
            if (img.classList.contains('lpdf-pdf-bg') || img.src.startsWith('data:image/png;base64,')) {
              img.remove()
            }
          })
          const textLines = (parsed.body.textContent || '')
            .split(/\r?\n/)
            .map(l => l.replace(/x?Click to edit text/gi, '').trim())
            .filter(Boolean)
          for (const line of textLines) {
            const escaped = line
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
            blocks.push(`<p>${escaped}</p>`)
          }
        }

        return blocks.length > 0 ? blocks.join('') : '<p></p>'
      } catch {
        return rawHtml
      }
    }, [])

    /* ── TipTap editor ── */
    const getInitialContent = useCallback(() => {
      if (!doc?.content) return ''
      const parsed = parsePdfPagesFromContent(doc.content)
      if (parsed && parsed.pages && parsed.pages.length > 0) {
        return parsed.pages.map((p) => elementsToTipTapHTML(p.elements)).join('')
      }
      return normalizeLegacyContent(doc.content)
    }, [doc?.content, normalizeLegacyContent])

    const editor = useEditor({
      extensions: [
        StarterKit.configure({
          paragraph: {
            HTMLAttributes: {},
          },
        }),
        PreserveStyles,
        WordParagraph,
        Table.configure({ resizable: true }),
        TableRow, TableHeader, TableCell,
        Image,
        Link.configure({ openOnClick: false }),
        Placeholder.configure({ placeholder: 'Start typing your document here…' }),
        TextAlign.configure({ types: ['heading', 'paragraph'] }),
        Underline, TextStyle, Color,
        FontFamily, FontSize, RichTextEffects,
        Highlight, Subscript, Superscript, BlockStyle,
        SmartPaste,
        PageBreakExtension,
      ],
      content: getInitialContent(),
      onUpdate: ({ editor }) => { updateContent(editor.getHTML()) },
      editorProps: {
        attributes: { class: 'ProseMirror' },
        transformPastedHTML: (html) => html,
      },
    })

    useImperativeHandle(ref, () => ({ editor: editor ?? null }))
    useEffect(() => { if (editor) onEditorReady?.(editor) }, [editor])
    useEffect(() => {
      if (!editor || doc?.content === undefined) return
      const parsed = parsePdfPagesFromContent(doc.content)
      if (parsed && parsed.pages && parsed.pages.length > 0) {
        const styledHtml = parsed.pages.map((p) => elementsToTipTapHTML(p.elements)).join('')
        if (editor.getHTML() !== styledHtml) {
          editor.commands.setContent(styledHtml, false)
        }
      } else {
        const importedHtml = normalizeLegacyContent(doc.content)
        if (editor.getHTML() !== importedHtml) {
          editor.commands.setContent(importedHtml, false)
        }
      }
    }, [doc?.id, editor, normalizeLegacyContent])

    /* ── Pagination engine ────────────────────────────────────────────────
       Single interactive <EditorContent> spans the stacked A4 pages.
       Whenever any line or block would cross a page's bottom body boundary
       (BODY_H), we inject a non-editable Decoration.widget spacer right
       before that line/block so it moves cleanly to the top of the next
       page's body — never slicing characters in half or overflowing into
       headers, footers, or above/below the pages.
    ─────────────────────────────────────────────────────────────────────── */
    const repaginate = useCallback(() => {
      if (!editor || editor.isDestroyed || !editor.view?.dom) return
      const dom = editor.view.dom as HTMLElement
      const scale = zoomRef.current / 100 || 1

      // 1. Synchronously hide existing page-break spacers (no paint occurs)
      const existingSpacers = Array.from(dom.querySelectorAll<HTMLElement>('.pm-page-break'))
      existingSpacers.forEach(el => { el.style.display = 'none' })

      const editorTop = dom.getBoundingClientRect().top
      const breaks: PageBreakSpec[] = []
      let cumulativeShift = 0
      let currentPage = 0
      let maxEffectiveBottom = BODY_H

      const pageStep = PAGE_H + PAGE_GAP
      // pageBodyEnd: effective trigger boundary (uses reduced BODY_H with safety pad)
      const pageBodyEnd = () => currentPage * pageStep + BODY_H
      // nextPageBodyStart: where the NEXT page's body begins in editor-local coords
      // = (page index + 1) * pageStep, because:
      //   page[n] starts at n*pageStep (editor-local), body starts there,
      //   then gap + header gets us to (n+1)*pageStep for the next body top
      const nextPageBodyStart = () => (currentPage + 1) * pageStep

      const getPosRect = (pos: number) => {
        const c = editor.view.coordsAtPos(pos)
        return {
          top: (c.top - editorTop) / scale + cumulativeShift,
          bottom: (c.bottom - editorTop) / scale + cumulativeShift,
        }
      }

      const pushBreak = (pos: number, topY: number) => {
        const spacer = Math.max(1, Math.ceil(nextPageBodyStart() - topY))
        breaks.push({ pos, height: spacer })
        cumulativeShift += spacer
        currentPage += 1
      }

      const processTextblock = (node: any, nodePos: number, naturalTop: number, naturalBottom: number) => {
        const start = nodePos + 1
        const end = nodePos + node.nodeSize - 1

        // Empty paragraph/heading: push whole block if it crosses
        if (start >= end) {
          while (naturalBottom + cumulativeShift > pageBodyEnd()) {
            pushBreak(nodePos, naturalTop + cumulativeShift)
          }
          maxEffectiveBottom = Math.max(maxEffectiveBottom, naturalBottom + cumulativeShift)
          return
        }

        let searchFrom = start
        while (naturalBottom + cumulativeShift > pageBodyEnd()) {
          const limit = pageBodyEnd()
          // If even the end-of-text coords fit (only bottom margin extends past limit), stop
          if (getPosRect(end).bottom <= limit) break

          // Binary search for first char position in [searchFrom, end] whose bottom > limit
          let lo = searchFrom
          let hi = end
          while (lo < hi) {
            const mid = Math.floor((lo + hi) / 2)
            if (getPosRect(mid).bottom > limit) {
              hi = mid
            } else {
              lo = mid + 1
            }
          }

          // Walk backward to the start of the overflowing visual line
          const lineTop = getPosRect(lo).top
          let lineStart = lo
          while (lineStart > searchFrom) {
            const prevRect = getPosRect(lineStart - 1)
            if (prevRect.bottom <= lineTop + 2) break
            lineStart -= 1
          }

          if (lineStart <= nodePos + 1 && searchFrom === start) {
            // Very first line of this block doesn't fit — push whole block
            const blockTop = Math.min(naturalTop + cumulativeShift, getPosRect(start).top)
            pushBreak(nodePos, blockTop)
            // After pushing whole block, continue checking if the rest spans further pages
          } else {
            const breakTop = getPosRect(lineStart).top
            pushBreak(lineStart, breakTop)
            searchFrom = lineStart + 1
            if (searchFrom > end) break
          }
        }
        maxEffectiveBottom = Math.max(maxEffectiveBottom, naturalBottom + cumulativeShift)
      }

      const processNode = (node: any, nodePos: number) => {
        const domNode = editor.view.nodeDOM(nodePos) as HTMLElement | null
        if (!domNode || typeof domNode.getBoundingClientRect !== 'function') return

        const rect = domNode.getBoundingClientRect()
        const naturalTop = (rect.top - editorTop) / scale
        const naturalBottom = (rect.bottom - editorTop) / scale
        const effectiveTop = naturalTop + cumulativeShift
        const effectiveBottom = naturalBottom + cumulativeShift

        // Fits completely on current page
        if (effectiveBottom <= pageBodyEnd()) {
          maxEffectiveBottom = Math.max(maxEffectiveBottom, effectiveBottom)
          return
        }

        // Container nodes: recurse into children so lists/blockquotes/tables paginate item-by-item
        const typeName = node.type.name
        if (
          typeName === 'bulletList' ||
          typeName === 'orderedList' ||
          typeName === 'blockquote' ||
          typeName === 'listItem'
        ) {
          let childOffset = nodePos + 1
          node.forEach((child: any) => {
            processNode(child, childOffset)
            childOffset += child.nodeSize
          })
          return
        }

        if (typeName === 'table') {
          let childOffset = nodePos + 1
          node.forEach((child: any) => {
            // tableBody / tableRow
            if (child.type.name === 'tableRow') {
              const rowDom = editor.view.nodeDOM(childOffset) as HTMLElement | null
              if (rowDom && typeof rowDom.getBoundingClientRect === 'function') {
                const rRect = rowDom.getBoundingClientRect()
                const rTop = (rRect.top - editorTop) / scale
                const rBottom = (rRect.bottom - editorTop) / scale
                if (rBottom + cumulativeShift > pageBodyEnd()) {
                  pushBreak(childOffset, rTop + cumulativeShift)
                }
                maxEffectiveBottom = Math.max(maxEffectiveBottom, rBottom + cumulativeShift)
              }
            } else {
              processNode(child, childOffset)
            }
            childOffset += child.nodeSize
          })
          return
        }

        if (node.isTextblock) {
          processTextblock(node, nodePos, naturalTop, naturalBottom)
          return
        }

        // Atomic / other block: push entire block to next page if it doesn't fit
        if (effectiveTop < pageBodyEnd() || effectiveTop >= pageBodyEnd()) {
          while (naturalBottom + cumulativeShift > pageBodyEnd()) {
            pushBreak(nodePos, naturalTop + cumulativeShift)
          }
        }
        maxEffectiveBottom = Math.max(maxEffectiveBottom, naturalBottom + cumulativeShift)
      }

      let offset = 0
      editor.state.doc.forEach((node) => {
        processNode(node, offset)
        offset += node.nodeSize
      })

      // 2. Restore spacer visibility synchronously before browser paints
      existingSpacers.forEach(el => { el.style.display = 'block' })

      // 3. Calculate total pages needed
      const neededPages = Math.max(
        1,
        currentPage + 1,
        Math.ceil((maxEffectiveBottom + PAGE_GAP) / pageStep)
      )
      setPageCount(neededPages)

      // 4. Dispatch breaks only if they actually changed
      const serialized = JSON.stringify(breaks)
      if (serialized !== lastBreaksRef.current) {
        lastBreaksRef.current = serialized
        const tr = editor.state.tr.setMeta(pageBreakPluginKey, breaks)
        editor.view.dispatch(tr)
      }
    }, [editor])

    useEffect(() => {
      if (!editor) return
      let rafId = 0
      const schedule = () => {
        cancelAnimationFrame(rafId)
        rafId = requestAnimationFrame(() => {
          repaginate()
        })
      }

      schedule()
      editor.on('update', schedule)

      const dom = editor.view.dom
      const onPaste = () => setTimeout(schedule, 0)
      dom.addEventListener('paste', onPaste)

      const ro = new ResizeObserver(schedule)
      ro.observe(dom)

      document.fonts?.ready?.then(schedule)

      return () => {
        cancelAnimationFrame(rafId)
        editor.off('update', schedule)
        dom.removeEventListener('paste', onPaste)
        ro.disconnect()
      }
    }, [editor, repaginate])

    const scale = zoom / 100

    // Total height of all pages + gaps, at 100% zoom
    const totalUnscaledH = pageCount * PAGE_H + (pageCount - 1) * PAGE_GAP + 40 // 40 = top+bottom padding
    const scaledContentH = totalUnscaledH * scale
    const containerWidth = PAGE_W

    return (
      <div
        ref={scrollRef}
        style={{
          flex: 1, overflowY: 'auto', overflowX: 'auto',
          background: '#F5F5F5',
          position: 'relative',
        }}
      >
        {/* Load Carlito (metric-compatible open-source Calibri) from Google Fonts */}
        <link
          href="https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&display=swap"
          rel="stylesheet"
        />

        {/* Global prose styles — injected once */}
        <style dangerouslySetInnerHTML={{ __html: PROSE_CSS }} />

        {/* Scroll spacer: gives the outer scroll container the right height */}
        <div style={{ height: scaledContentH, minWidth: containerWidth * scale + 40, position: 'relative' }}>
          {/* Ruler — fixed to top of scroll area, scales with zoom */}
          <div style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            display: 'flex',
            justifyContent: 'center',
            background: '#F5F5F5',
          }}>
            <div style={{
              width: containerWidth * scale,
              height: 20,
              background: '#f0f0f0',
              borderBottom: '1px solid #bbb',
              position: 'relative', overflow: 'hidden',
              transition: 'width 0.1s',
            }}>
              <RulerTicks totalCm={21} scale={scale} />
            </div>
          </div>

        {/* ── Pages wrapper — transform:scale keeps only canvas scaled ── */}
        <div style={{
          position: 'absolute',
          top: 20, // below ruler
          left: '50%',
          transform: `translateX(-50%) scale(${scale})`,
          transformOrigin: 'top center',
        }}>
          {/* Visual paper sheets + content */}
          <div
            ref={paperRef}
            style={{
              position: 'relative',
              width: containerWidth,
              display: 'flex',
              flexDirection: 'column',
              gap: PAGE_GAP,
              alignItems: 'center',
            }}
          >
            {/* ── TipTap Multi-Page Word Flow Editor ── */}
            <div
              className="lpdf-edit-layer"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: PAGE_GAP,
                alignItems: 'center',
                position: 'relative',
                width: PAGE_W,
              }}
            >
              {Array.from({ length: pageCount }, (_, i) => (
                <div
                  key={i}
                  style={{
                    width: PAGE_W,
                    height: PAGE_H,
                    background: '#fff',
                    boxShadow: '0 2px 16px rgba(0,0,0,0.35)',
                    boxSizing: 'border-box',
                    flexShrink: 0,
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {/* ── HEADER (every page) ── */}
                  <div style={{
                    height: HEADER_H,
                    paddingLeft: MARGIN_L, paddingRight: MARGIN_R,
                    flexShrink: 0,
                    boxSizing: 'border-box',
                    position: 'relative',
                    zIndex: 6,
                    background: '#fff',
                  }}>
                    <HeaderFooterZone
                      type="header"
                      value={headerText}
                      active={activeZone === 'header'}
                      onActivate={() => setActiveZone('header')}
                      onDeactivate={() => setActiveZone(null)}
                      onChange={handleHeaderChange}
                    />
                  </div>

                  {/* ── BODY PAPER AREA ── */}
                  <div style={{ flex: 1 }} />

                  {/* ── FOOTER (every page) ── */}
                  <div style={{
                    height: FOOTER_H,
                    paddingLeft: MARGIN_L, paddingRight: MARGIN_R,
                    flexShrink: 0,
                    boxSizing: 'border-box',
                    position: 'relative',
                    zIndex: 6,
                    background: '#fff',
                  }}>
                    <HeaderFooterZone
                      type="footer"
                      value={footerText}
                      active={activeZone === 'footer'}
                      onActivate={() => setActiveZone('footer')}
                      onDeactivate={() => setActiveZone(null)}
                      onChange={handleFooterChange}
                    />
                  </div>

                  {/* Page number badge */}
                  <div style={{
                    position: 'absolute', bottom: 6, right: 10,
                    fontSize: 9, color: '#bbb', pointerEvents: 'none',
                    zIndex: 7,
                  }}>
                    {i + 1} / {pageCount}
                  </div>
                </div>
              ))}

              {/* ── Single continuous interactive TipTap Editor overlay ── */}
              <div
                className="tiptap-wrapper"
                style={{
                  position: 'absolute',
                  top: MARGIN_T,
                  left: MARGIN_L,
                  width: BODY_W,
                  zIndex: 5,
                }}
              >
                <EditorContent editor={editor} />
              </div>

              {/* ── Footer + gap mask strips ──────────────────────────────────────────
                   Placed AFTER tiptap-wrapper so same-zIndex stacking paints them
                   on top of any editor text that overflows into footer / gap zones.
                   • White band (height=MARGIN_B): masks the page bottom margin & footer area
                   • Gray band  (height=PAGE_GAP): restores the inter-page gap colour
                   The next page's HeaderFooterZone (zIndex 6) handles the header area.
              ─────────────────────────────────────────────────────────────────────── */}
              {Array.from({ length: pageCount }, (_, i) => {
                const footerTop = i * (PAGE_H + PAGE_GAP) + MARGIN_T + BODY_H_TOTAL
                return (
                  <div key={`mask-${i}`} style={{ position: 'absolute', top: footerTop, left: 0, width: PAGE_W, zIndex: 5, pointerEvents: 'none' }}>
                    <div style={{ height: MARGIN_B, background: '#fff' }} />
                    {i < pageCount - 1 && (
                      <div style={{ height: PAGE_GAP, background: '#F5F5F5' }} />
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        </div> {/* end scroll spacer */}
      </div>
    )
  }
)

export default TipTapEditor

/* ─── ProseMirror CSS (Microsoft Word exact typography) ─── */
const PROSE_CSS = `
  .ProseMirror {
    outline: none;
    min-height: ${BODY_H_TOTAL}px;
    padding-bottom: ${BODY_BOTTOM_PAD + 4}px;
    font-family: 'Calibri', 'Carlito', sans-serif;
    font-size: 11pt;
    line-height: 1.0791;        /* Word's exact "single" line spacing */
    color: #000000;
    word-spacing: 0px;
    -webkit-font-smoothing: antialiased;
  }
  .ProseMirror p {
    margin: 0 0 8pt 0;          /* Word "After paragraph" spacing = 8pt */
    orphans: 2;
    widows: 2;
  }
  .ProseMirror h1 {
    font-size: 16pt;
    font-family: 'Calibri Light', 'Carlito', sans-serif;
    color: #2E74B5;             /* Word's exact Heading 1 color */
    font-weight: 400;
    margin: 12pt 0 3pt 0;
    line-height: 1.0791;
  }
  .ProseMirror h2 {
    font-size: 13pt;
    font-family: 'Calibri Light', 'Carlito', sans-serif;
    color: #2E74B5;
    font-weight: 400;
    margin: 2pt 0 3pt 0;
    line-height: 1.0791;
  }
  .ProseMirror h3 { font-size: 13pt; font-weight: 700; color: #374151; margin: 8pt 0 3pt; }
  .ProseMirror h4 { font-size: 11pt; font-weight: 700; color: #374151; margin: 6pt 0 3pt; }
  .ProseMirror ul, .ProseMirror ol { margin: 4pt 0 4pt 24pt; padding: 0; }
  .ProseMirror li { margin-bottom: 2pt; }
  .ProseMirror ul li { list-style-type: disc; }
  .ProseMirror ul ul li { list-style-type: circle; }
  .ProseMirror ul ul ul li { list-style-type: square; }
  .ProseMirror ol li { list-style-type: decimal; }
  .ProseMirror ol ol li { list-style-type: lower-alpha; }
  .ProseMirror ol ol ol li { list-style-type: lower-roman; }
  .ProseMirror blockquote { border-left: 3px solid #2b579a; padding-left: 12pt; margin: 8pt 0; color: #555; font-style: italic; }
  .ProseMirror code { background: #f3f4f6; border: 1px solid #e0e0e0; border-radius: 2px; padding: 1px 4px; font-size: 10pt; font-family: 'Cascadia Code', Consolas, monospace; }
  .ProseMirror pre { background: #1e293b; border-radius: 4px; padding: 12pt; overflow-x: auto; margin: 8pt 0; }
  .ProseMirror pre code { background: none; border: none; color: #e2e8f0; font-size: 9.5pt; }
  .ProseMirror table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
  .ProseMirror th, .ProseMirror td { border: 1px solid #c8c8c8; padding: 6px 8px; font-size: 10pt; }
  .ProseMirror th { background: #f0f4f9; font-weight: 600; color: #1f3864; }
  .ProseMirror tr:nth-child(even) td { background: #f9fafb; }
  .ProseMirror a { color: #2b579a; text-decoration: underline; }
  .ProseMirror hr { border: none; border-top: 1px solid #d0d0d0; margin: 12pt 0; }
  .ProseMirror img { max-width: 100%; border-radius: 2px; box-shadow: 0 1px 4px rgba(0,0,0,0.1); }
  .ProseMirror p.is-editor-empty:first-child::before { color: #aaa; content: attr(data-placeholder); float: left; height: 0; pointer-events: none; }
  .show-formatting .ProseMirror p::after { content: '¶'; color: #aaa; font-size: 0.8em; margin-left: 2px; }
  .show-formatting .ProseMirror br::after { content: '↵'; color: #aaa; }
`

/* ─── Ruler ticks ─── */
function RulerTicks({ totalCm, scale }: { totalCm: number; scale: number }) {
  const ticks = []
  for (let i = 0; i <= totalCm * 10; i++) {
    const isMajor = i % 10 === 0
    const isMid   = i % 5 === 0
    const left = `${(i / (totalCm * 10)) * 100}%`
    ticks.push(
      <div key={i} style={{
        position: 'absolute', left, bottom: 0,
        width: 1, height: isMajor ? 12 : isMid ? 8 : 4,
        background: '#888', transform: 'translateX(-50%)',
      }} />,
      isMajor && i > 0 && i < totalCm * 10 ? (
        <div key={`l${i}`} style={{
          position: 'absolute', left, top: 2,
          fontSize: 8, color: '#666',
          transform: 'translateX(-50%)',
          pointerEvents: 'none',
        }}>{i / 10}</div>
      ) : null,
    )
  }
  return <>{ticks}</>
}
