'use client'
import { useState, useRef, useEffect, useCallback, useImperativeHandle, forwardRef } from 'react'
import { useEditorStore } from '@/store/editorStore'

export interface ConvertedPdfEditorRef {
  applyFormatting: (command: string, value?: any) => void
}

interface ConvertedPdfEditorProps {
  initialHtml: string
  zoom: number
  onZoomChange?: (z: number) => void
  onSelectionChange?: (hasSelection: boolean, styles: { isBold?: boolean; isItalic?: boolean; isUnderline?: boolean; font?: string; size?: string; color?: string; align?: string }) => void
}

const ConvertedPdfEditor = forwardRef<ConvertedPdfEditorRef, ConvertedPdfEditorProps>(
  function ConvertedPdfEditor({
    initialHtml,
    zoom,
    onZoomChange,
    onSelectionChange,
  }, ref) {
    const { updateContent } = useEditorStore()
    const containerRef = useRef<HTMLDivElement>(null)
    const activeSpanRef = useRef<HTMLElement | null>(null)
    const [selectedSpan, setSelectedSpan] = useState<HTMLElement | null>(null)

    // Sync edits back to store
    const syncHtmlToStore = useCallback(() => {
      if (!containerRef.current) return
      const pagesEl = containerRef.current.querySelector('.lpdf-pdf-pages')
      if (pagesEl) {
        updateContent(pagesEl.outerHTML)
      }
    }, [updateContent])

    // Update parent ribbon about active formatting
    const notifySelectionStyles = useCallback((el: HTMLElement | null) => {
      if (!onSelectionChange) return
      if (!el) {
        onSelectionChange(false, {})
        return
      }
      const cs = window.getComputedStyle(el)
      onSelectionChange(true, {
        isBold: el.style.fontWeight === 'bold' || el.style.fontWeight === '700' || cs.fontWeight === '700' || cs.fontWeight === 'bold',
        isItalic: el.style.fontStyle === 'italic' || cs.fontStyle === 'italic',
        isUnderline: el.style.textDecoration?.includes('underline') || cs.textDecorationLine?.includes('underline'),
        font: el.style.fontFamily?.replace(/['"]/g, '') || cs.fontFamily?.replace(/['"]/g, '').split(',')[0],
        size: el.style.fontSize ? String(Math.round(parseFloat(el.style.fontSize))) : '11',
        color: el.style.color || cs.color,
        align: el.style.textAlign || cs.textAlign || 'left',
      })
    }, [onSelectionChange])

    // Expose formatting commands to WordRibbon
    useImperativeHandle(ref, () => ({
      applyFormatting: (command: string, value?: any) => {
        let target = activeSpanRef.current || selectedSpan
        // If no span is selected, check window selection
        if (!target) {
          const sel = window.getSelection()
          if (sel && sel.anchorNode) {
            const node = sel.anchorNode instanceof HTMLElement ? sel.anchorNode : sel.anchorNode.parentElement
            if (node && node.closest('.lpdf-pdf-span')) {
              target = node.closest('.lpdf-pdf-span') as HTMLElement
            }
          }
        }

        if (!target) return

        target.contentEditable = 'true'

        switch (command) {
          case 'bold': {
            const isB = target.style.fontWeight === 'bold' || target.style.fontWeight === '700'
            target.style.fontWeight = isB ? 'normal' : 'bold'
            break
          }
          case 'italic': {
            const isI = target.style.fontStyle === 'italic'
            target.style.fontStyle = isI ? 'normal' : 'italic'
            break
          }
          case 'underline': {
            const isU = target.style.textDecoration?.includes('underline')
            target.style.textDecoration = isU ? 'none' : 'underline'
            break
          }
          case 'strike': {
            const isS = target.style.textDecoration?.includes('line-through')
            target.style.textDecoration = isS ? 'none' : 'line-through'
            break
          }
          case 'fontFamily': {
            if (value) target.style.fontFamily = value
            break
          }
          case 'fontSize': {
            if (value) target.style.fontSize = `${value}pt`
            break
          }
          case 'color': {
            if (value) target.style.color = value
            break
          }
          case 'highlight': {
            target.style.backgroundColor = value === 'none' ? 'transparent' : (value || '#FFE066')
            break
          }
          case 'align': {
            if (value) target.style.textAlign = value
            break
          }
        }

        // Ensure text is visibly styled
        if (target.style.color === 'transparent' || !target.style.color) {
          target.style.color = '#1f2937'
        }

        notifySelectionStyles(target)
        syncHtmlToStore()
      }
    }), [selectedSpan, notifySelectionStyles, syncHtmlToStore])

    // Ensure all existing text spans in the container are marked contentEditable and ready
    useEffect(() => {
      if (!containerRef.current) return
      const spans = containerRef.current.querySelectorAll<HTMLElement>('.lpdf-pdf-span')
      spans.forEach(span => {
        span.contentEditable = 'true'
      })
    }, [initialHtml])

    // Handle wheel zoom with Ctrl key
    useEffect(() => {
      const el = containerRef.current
      if (!el || !onZoomChange) return
      const handler = (e: WheelEvent) => {
        if (!e.ctrlKey) return
        e.preventDefault()
        e.stopPropagation()
        const delta = e.deltaY > 0 ? -10 : 10
        onZoomChange(Math.min(200, Math.max(50, zoom + delta)))
      }
      el.addEventListener('wheel', handler, { passive: false })
      return () => el.removeEventListener('wheel', handler)
    }, [zoom, onZoomChange])

    // Click or focus on text span to select & edit
    const activateSpan = (target: HTMLElement) => {
      target.contentEditable = 'true'
      target.style.color = target.style.color && target.style.color !== 'transparent' ? target.style.color : '#111827'
      if (!target.style.background) {
        target.style.background = 'rgba(255, 255, 255, 0.95)'
      }
      activeSpanRef.current = target
      setSelectedSpan(target)
      notifySelectionStyles(target)
      target.focus()
    }

    const handleClick = (e: React.MouseEvent) => {
      const target = (e.target as HTMLElement).closest('.lpdf-pdf-span') as HTMLElement | null
      if (target) {
        activateSpan(target)
      } else {
        // If clicked outside, don't clear target if it's within a custom box being edited
        activeSpanRef.current = null
        setSelectedSpan(null)
        notifySelectionStyles(null)
      }
    }

    const handleMouseDown = (e: React.MouseEvent) => {
      const target = (e.target as HTMLElement).closest('.lpdf-pdf-span') as HTMLElement | null
      if (target) {
        target.contentEditable = 'true'
      }
    }

    // Double click to insert new text box
    const handleDoubleClick = (e: React.MouseEvent) => {
      const target = e.target as HTMLElement
      const pageEl = target.closest('.lpdf-pdf-page') as HTMLElement
      if (!pageEl) return
      if (target.closest('.lpdf-pdf-span')) return

      const rect = pageEl.getBoundingClientRect()
      const scale = zoom / 100
      const x = Math.max(10, (e.clientX - rect.left) / scale)
      const y = Math.max(10, (e.clientY - rect.top) / scale)

      let textLayer = pageEl.querySelector('.lpdf-pdf-text-layer')
      if (!textLayer) {
        textLayer = document.createElement('div')
        textLayer.className = 'lpdf-pdf-text-layer'
        pageEl.appendChild(textLayer)
      }

      const newSpan = document.createElement('span')
      newSpan.className = 'lpdf-pdf-span lpdf-pdf-span-custom'
      newSpan.style.left = `${x.toFixed(2)}px`
      newSpan.style.top = `${y.toFixed(2)}px`
      newSpan.style.fontSize = '12pt'
      newSpan.style.fontFamily = 'Calibri, Arial, sans-serif'
      newSpan.style.color = '#1f2937'
      newSpan.style.background = 'rgba(255, 255, 255, 0.92)'
      newSpan.style.padding = '2px 6px'
      newSpan.style.borderRadius = '3px'
      newSpan.style.border = '1px dashed #7C3AED'
      newSpan.style.cursor = 'text'
      newSpan.contentEditable = 'true'
      newSpan.innerText = 'Type text here'

      textLayer.appendChild(newSpan)
      newSpan.focus()
      activeSpanRef.current = newSpan
      setSelectedSpan(newSpan)
      notifySelectionStyles(newSpan)
      syncHtmlToStore()
    }

    const handleBlur = (e: React.FocusEvent) => {
      const target = e.target as HTMLElement
      if (target && target.classList.contains('lpdf-pdf-span')) {
        if (target.classList.contains('lpdf-pdf-span-custom') && !target.innerText.trim()) {
          target.remove()
        }
        syncHtmlToStore()
      }
    }

    const handleInput = () => {
      syncHtmlToStore()
    }

    const scale = zoom / 100

    return (
      <div
        ref={containerRef}
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'auto',
          background: '#F5F5F5',
          position: 'relative',
          height: '100%',
        }}
        onClick={handleClick}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
        onBlur={handleBlur}
        onInput={handleInput}
      >
        {/* Horizontal Ruler — fixed to top matching image */}
        <div style={{
          position: 'sticky',
          top: 0,
          zIndex: 10,
          display: 'flex',
          justifyContent: 'center',
          background: '#F5F5F5',
        }}>
          <div style={{
            width: 794 * scale,
            height: 20,
            background: '#f0f0f0',
            borderBottom: '1px solid #bbb',
            position: 'relative',
            overflow: 'hidden',
            transition: 'width 0.1s',
          }}>
            <PdfRulerTicks totalCm={21} scale={scale} />
          </div>
        </div>

        {/* Pages Container with scale zoom */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            transform: `scale(${scale})`,
            transformOrigin: 'top center',
            transition: 'transform 0.08s ease-out',
            padding: '20px 0 60px',
          }}
        >
          <div
            className="lpdf-pdf-editor-container"
            dangerouslySetInnerHTML={{ __html: initialHtml }}
          />
        </div>

        <style>{`
          .lpdf-pdf-pages {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 20px;
          }
          .lpdf-pdf-page {
            position: relative;
            flex-shrink: 0;
            background: #fff;
            box-shadow: 0 4px 20px rgba(0,0,0,0.18), 0 0 0 1px rgba(0,0,0,0.06);
            overflow: hidden;
            border-radius: 2px;
          }
          .lpdf-pdf-bg {
            display: block;
            width: 100%;
            height: 100%;
            object-fit: contain;
            user-select: none;
            -webkit-user-select: none;
            pointer-events: none;
          }
          .lpdf-pdf-text-layer {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            overflow: hidden;
            z-index: 10;
            pointer-events: auto;
          }
          .lpdf-pdf-span {
            position: absolute;
            white-space: pre;
            color: transparent;
            cursor: text;
            pointer-events: auto;
            user-select: text;
            -webkit-user-select: text;
            transform-origin: 0% 100%;
            line-height: 1;
            border-radius: 2px;
          }
          .lpdf-pdf-span:hover {
            background: rgba(26, 115, 232, 0.18) !important;
            outline: 1px dashed rgba(26, 115, 232, 0.7);
          }
          .lpdf-pdf-span:focus, .lpdf-pdf-span[contenteditable="true"]:focus, .lpdf-pdf-span[contenteditable="true"] {
            outline: 2px solid #7C3AED !important;
            color: #111827 !important;
            background: #ffffff !important;
            box-shadow: 0 2px 10px rgba(0,0,0,0.25);
            z-index: 1000 !important;
            padding: 1px 4px;
          }
          .lpdf-pdf-span-custom {
            z-index: 50;
            pointer-events: auto !important;
          }
          .lpdf-pdf-span::selection {
            background: rgba(26, 115, 232, 0.35);
            color: transparent;
          }
        `}</style>
      </div>
    )
  }
)

function PdfRulerTicks({ totalCm, scale }: { totalCm: number; scale: number }) {
  const ticks = []
  for (let i = 0; i <= totalCm * 10; i++) {
    const isMajor = i % 10 === 0
    const isMid = i % 5 === 0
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

export default ConvertedPdfEditor
