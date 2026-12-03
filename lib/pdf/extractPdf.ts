import zlib from 'zlib'

export interface PdfElementText {
  type: 'text'
  x: number
  y: number
  w: number
  h: number
  text: string
  fontFamily: string
  fontSize: number
  fontWeight: string
  fontStyle?: string
  textDecoration?: string
  color: string
  lineHeight?: number
  textAlign?: string
  letterSpacing?: number
}

export interface PdfElementImage {
  type: 'image'
  x: number
  y: number
  w: number
  h: number
  src: string
}

export interface PdfElementRect {
  type: 'rect'
  x: number
  y: number
  w: number
  h: number
  fill?: string
  stroke?: string
  strokeWidth?: number
}

export type PdfElement = PdfElementText | PdfElementImage | PdfElementRect

export interface PdfPageData {
  pageNumber: number
  width: number
  height: number
  elements: PdfElement[]
}

export interface PdfImportResult {
  pages: PdfPageData[]
  header?: { text: string; y: number }
  footer?: { text: string; y: number }
  title: string
  html: string
}

/* ── Pure Node.js PNG encoder (zero external dependencies) ── */
function crc32(buf: Buffer): number {
  let crc = -1
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i]
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0)
    }
  }
  return (crc ^ -1) >>> 0
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(typeAndData), 0)
  return Buffer.concat([len, typeAndData, crcBuf])
}

export function encodeRgbaToPng(width: number, height: number, rgba: Buffer): Buffer {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // 8-bit depth
  ihdr[9] = 6 // color type 6: RGBA
  ihdr[10] = 0 // deflate
  ihdr[11] = 0 // filter
  ihdr[12] = 0 // no interlace

  const stride = width * 4
  const filtered = Buffer.alloc(height * (stride + 1))
  for (let y = 0; y < height; y++) {
    filtered[y * (stride + 1)] = 0 // filter byte: None
    rgba.copy(filtered, y * (stride + 1) + 1, y * stride, (y + 1) * stride)
  }

  const idatData = zlib.deflateSync(filtered)
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idatData),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

/* Convert PDF Image Object to base64 data URI */
export function imageToPngDataUri(img: any): string | null {
  if (!img || !img.width || !img.height) return null
  const width = img.width
  const height = img.height
  const data = img.data
  if (!data || data.length === 0) return null

  let rgba: Buffer
  const totalPixels = width * height

  if (data.length >= totalPixels * 4) {
    rgba = Buffer.from(data.buffer, data.byteOffset, totalPixels * 4)
  } else if (data.length >= totalPixels * 3) {
    rgba = Buffer.alloc(totalPixels * 4)
    for (let i = 0, j = 0; i < totalPixels * 3; i += 3, j += 4) {
      rgba[j] = data[i]
      rgba[j + 1] = data[i + 1]
      rgba[j + 2] = data[i + 2]
      rgba[j + 3] = 255
    }
  } else if (data.length >= totalPixels) {
    // Grayscale
    rgba = Buffer.alloc(totalPixels * 4)
    for (let i = 0, j = 0; i < totalPixels; i++, j += 4) {
      const g = data[i]
      rgba[j] = g
      rgba[j + 1] = g
      rgba[j + 2] = g
      rgba[j + 3] = 255
    }
  } else {
    return null
  }

  const pngBuf = encodeRgbaToPng(width, height, rgba)
  return `data:image/png;base64,${pngBuf.toString('base64')}`
}

/* ── Font mapping: PDF font name to Web font family, weight, style ── */
export function mapPdfFont(fontName: string): { fontFamily: string; fontWeight: string; fontStyle: string } {
  const clean = (fontName || '').replace(/^[A-Z]{6}\+/i, '').trim()
  const lower = clean.toLowerCase()

  let fontFamily = "Arial, 'Segoe UI', sans-serif"
  if (lower.includes('times') || lower.includes('cambria') || lower.includes('georgia') || lower.includes('serif') || lower.includes('garamond') || lower.includes('minion')) {
    fontFamily = "'Times New Roman', Times, Georgia, serif"
  } else if (lower.includes('courier') || lower.includes('mono') || lower.includes('consolas') || lower.includes('menlo')) {
    fontFamily = "'Courier New', Consolas, monospace"
  } else if (lower.includes('calibri')) {
    fontFamily = "'Calibri', 'Segoe UI', Arial, sans-serif"
  } else if (lower.includes('segoe')) {
    fontFamily = "'Segoe UI', Tahoma, Arial, sans-serif"
  } else if (lower.includes('tahoma')) {
    fontFamily = "Tahoma, 'Segoe UI', sans-serif"
  } else if (lower.includes('trebuchet')) {
    fontFamily = "'Trebuchet MS', 'Lucida Sans Unicode', sans-serif"
  } else if (lower.includes('verdana')) {
    fontFamily = "Verdana, Geneva, sans-serif"
  } else if (lower.includes('helvetica') || lower.includes('arial') || lower.includes('sans')) {
    fontFamily = "Arial, Helvetica, 'Segoe UI', sans-serif"
  }

  const isBold =
    lower.includes('bold') ||
    lower.includes('black') ||
    lower.includes('heavy') ||
    lower.includes('bld') ||
    lower.includes('w7') ||
    lower.includes('w8') ||
    lower.includes('w9') ||
    lower.includes('semibold') ||
    lower.includes('demi')
  const isItalic = lower.includes('italic') || lower.includes('oblique') || lower.includes('ital') || lower.includes('slanted')

  return {
    fontFamily,
    fontWeight: isBold ? '700' : '400',
    fontStyle: isItalic ? 'italic' : 'normal',
  }
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) => {
    const clamped = Math.max(0, Math.min(255, Math.round(v)))
    return clamped.toString(16).padStart(2, '0')
  }
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/* ── Main PDF Extractor ── */
export async function extractPdfFromBuffer(
  pdfBuffer: Uint8Array | Buffer | ArrayBuffer,
  fileName?: string
): Promise<PdfImportResult> {
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf.mjs')

  // Configure worker for server (main-thread execution) vs client (CDN)
  if (typeof window === 'undefined') {
    try {
      const pdfWorker = await import('pdfjs-dist/legacy/build/pdf.worker.mjs')
      ;(globalThis as any).pdfjsWorker = pdfWorker
    } catch {}
    pdfjsLib.GlobalWorkerOptions.workerSrc = ''
  } else if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`
  }
  
  // Ensure pure Uint8Array (pdfjs-dist explicitly checks Buffer.isBuffer and throws on Node.js Buffers)
  let uint8Data: Uint8Array
  if (pdfBuffer instanceof ArrayBuffer) {
    uint8Data = new Uint8Array(pdfBuffer)
  } else {
    const rawBuf = Buffer.isBuffer(pdfBuffer) ? pdfBuffer : Buffer.from(pdfBuffer.buffer, pdfBuffer.byteOffset, pdfBuffer.byteLength)
    uint8Data = new Uint8Array(rawBuf.buffer.slice(rawBuf.byteOffset, rawBuf.byteOffset + rawBuf.byteLength))
  }

  const loadingTask = pdfjsLib.getDocument({
    data: uint8Data,
    useSystemFonts: true,
    disableFontFace: true,
  })
  const pdf = await loadingTask.promise
  const numPages = pdf.numPages
  const pages: PdfPageData[] = []

  // Scale: 96 / 72 = 1.3333333333333333 (converting PDF 72pt to 96dpi pixels)
  const SCALE = 96 / 72

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdf.getPage(pageNum)
    const viewport = page.getViewport({ scale: SCALE })
    const pageWidth = Math.round(viewport.width)
    const pageHeight = Math.round(viewport.height)

    const elements: PdfElement[] = []

    // 1. Operator List parsing (for images, CTM matrices, colors, rects)
    const opList = await page.getOperatorList()
    let currentCtm = [1, 0, 0, 1, 0, 0]
    const ctmStack: number[][] = []
    let currentFillColor = '#000000'
    let currentStrokeColor = '#000000'
    let currentLineWidth = 1

    // Pending path operations
    let pendingRects: Array<{ x: number; y: number; w: number; h: number }> = []

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i]
      const args = opList.argsArray[i]

      if (fn === pdfjsLib.OPS.save) {
        ctmStack.push([...currentCtm])
      } else if (fn === pdfjsLib.OPS.restore) {
        if (ctmStack.length > 0) currentCtm = ctmStack.pop()!
      } else if (fn === pdfjsLib.OPS.transform) {
        currentCtm = pdfjsLib.Util.transform(currentCtm, args)
      } else if (fn === pdfjsLib.OPS.setFillRGBColor) {
        const [r, g, b] = args
        currentFillColor = rgbToHex(r * 255, g * 255, b * 255)
      } else if (fn === pdfjsLib.OPS.setStrokeRGBColor) {
        const [r, g, b] = args
        currentStrokeColor = rgbToHex(r * 255, g * 255, b * 255)
      } else if (fn === pdfjsLib.OPS.setFillGray) {
        const g = args[0]
        currentFillColor = rgbToHex(g * 255, g * 255, g * 255)
      } else if (fn === pdfjsLib.OPS.setStrokeGray) {
        const g = args[0]
        currentStrokeColor = rgbToHex(g * 255, g * 255, g * 255)
      } else if (fn === pdfjsLib.OPS.setLineWidth) {
        currentLineWidth = Math.max(0.5, (args[0] || 1) * SCALE)
      } else if (fn === pdfjsLib.OPS.rectangle) {
        // [x, y, w, h] in user space
        const [rx, ry, rw, rh] = args
        // Apply 2D affine matrix transformation:
        // x' = ctm[0]*x + ctm[2]*y + ctm[4]
        // y' = ctm[1]*x + ctm[3]*y + ctm[5]
        const p1x = currentCtm[0] * rx + currentCtm[2] * ry + currentCtm[4]
        const p1y = currentCtm[1] * rx + currentCtm[3] * ry + currentCtm[5]
        const p2x = currentCtm[0] * (rx + rw) + currentCtm[2] * (ry + rh) + currentCtm[4]
        const p2y = currentCtm[1] * (rx + rw) + currentCtm[2] * (ry + rh) + currentCtm[5]

        const [v1x, v1y] = viewport.convertToViewportPoint(p1x, p1y)
        const [v2x, v2y] = viewport.convertToViewportPoint(p2x, p2y)
        const left = Math.min(v1x, v2x)
        const top = Math.min(v1y, v2y)
        const width = Math.abs(v1x - v2x)
        const height = Math.abs(v1y - v2y)
        if (width > 1 && height > 1) {
          pendingRects.push({ x: Math.round(left), y: Math.round(top), w: Math.round(width), h: Math.round(height) })
        }
      } else if (fn === pdfjsLib.OPS.fill || fn === pdfjsLib.OPS.eoFill) {
        for (const r of pendingRects) {
          elements.push({
            type: 'rect',
            x: r.x,
            y: r.y,
            w: r.w,
            h: r.h,
            fill: currentFillColor,
          })
        }
        pendingRects = []
      } else if (fn === pdfjsLib.OPS.stroke) {
        for (const r of pendingRects) {
          elements.push({
            type: 'rect',
            x: r.x,
            y: r.y,
            w: r.w,
            h: r.h,
            stroke: currentStrokeColor,
            strokeWidth: currentLineWidth,
          })
        }
        pendingRects = []
      } else if (fn === pdfjsLib.OPS.constructPath) {
        // Clear pending rects if not matched
        pendingRects = []
      } else if (fn === pdfjsLib.OPS.paintImageXObject || fn === pdfjsLib.OPS.paintInlineImageXObject) {
        const imgName = args[0]
        try {
          const imgObj = await new Promise<any>((resolve) => {
            page.objs.get(imgName, (img: any) => resolve(img))
          })

          if (imgObj) {
            const dataUri = imageToPngDataUri(imgObj)
            if (dataUri) {
              const [e, f] = [currentCtm[4], currentCtm[5]]
              const a = Math.hypot(currentCtm[0], currentCtm[1])
              const d = Math.hypot(currentCtm[2], currentCtm[3])
              const topPdfY = f + (currentCtm[3] >= 0 ? d : 0)
              const [vx, vy] = viewport.convertToViewportPoint(e, topPdfY)
              const imgW = Math.round(a * SCALE)
              const imgH = Math.round(d * SCALE)

              elements.push({
                type: 'image',
                x: Math.round(vx),
                y: Math.round(vy),
                w: Math.max(4, imgW),
                h: Math.max(4, imgH),
                src: dataUri,
              })
            }
          }
        } catch {
          // Ignore individual image decode error
        }
      }
    }

    // 2. Text Content Extraction
    const textContent = await page.getTextContent({ includeMarkedContent: true })

    interface RawSpan {
      x: number
      y: number
      w: number
      h: number
      text: string
      fontFamily: string
      fontSize: number
      fontWeight: string
      fontStyle: string
      color: string
    }

    const rawSpans: RawSpan[] = []

    for (const item of textContent.items) {
      if (!('str' in item) || !item.str) continue
      const str = item.str
      if (!str.trim()) continue

      const tx = item.transform
      const fontHeight = Math.hypot(tx[1], tx[3]) || item.height || 12
      const [vx, vy] = viewport.convertToViewportPoint(tx[4], tx[5])
      const h = Math.round(fontHeight * SCALE * 10) / 10
      const w = Math.round(item.width * SCALE * 10) / 10
      const x = Math.round(vx * 10) / 10
      // In PDF vy is baseline, so top is approx vy - (fontHeight * 0.82)
      const y = Math.max(0, Math.round((vy - h * 0.85) * 10) / 10)

      const fontMeta = mapPdfFont(item.fontName || '')
      const fontSize = Math.max(6, Math.round(h * 0.95))

      rawSpans.push({
        x,
        y,
        w,
        h,
        text: str,
        fontFamily: fontMeta.fontFamily,
        fontSize,
        fontWeight: fontMeta.fontWeight,
        fontStyle: fontMeta.fontStyle,
        color: currentFillColor,
      })
    }

    // Sort spans top-to-bottom, left-to-right
    rawSpans.sort((a, b) => (Math.abs(a.y - b.y) <= 3 ? a.x - b.x : a.y - b.y))

    // Merge adjacent text spans on the same visual line with the same font properties
    const mergedSpans: PdfElementText[] = []
    let current: RawSpan | null = null

    for (const span of rawSpans) {
      if (!current) {
        current = { ...span }
        continue
      }

      const sameLine = Math.abs(current.y - span.y) <= 3
      const sameStyle =
        current.fontFamily === span.fontFamily &&
        Math.abs(current.fontSize - span.fontSize) <= 1 &&
        current.fontWeight === span.fontWeight &&
        current.fontStyle === span.fontStyle &&
        current.color === span.color

      const horizontalGap = span.x - (current.x + current.w)

      if (sameLine && sameStyle && horizontalGap >= -2 && horizontalGap <= current.fontSize * 0.9) {
        // Merge into current span
        const addSpace = horizontalGap > current.fontSize * 0.2 && !current.text.endsWith(' ') && !span.text.startsWith(' ')
        current.text += (addSpace ? ' ' : '') + span.text
        current.w = Math.round((span.x + span.w - current.x) * 10) / 10
        current.h = Math.max(current.h, span.h)
      } else {
        mergedSpans.push({
          type: 'text',
          x: current.x,
          y: current.y,
          w: current.w,
          h: current.h,
          text: current.text,
          fontFamily: current.fontFamily,
          fontSize: current.fontSize,
          fontWeight: current.fontWeight,
          fontStyle: current.fontStyle,
          color: current.color,
          lineHeight: 1.25,
        })
        current = { ...span }
      }
    }

    if (current) {
      mergedSpans.push({
        type: 'text',
        x: current.x,
        y: current.y,
        w: current.w,
        h: current.h,
        text: current.text,
        fontFamily: current.fontFamily,
        fontSize: current.fontSize,
        fontWeight: current.fontWeight,
        fontStyle: current.fontStyle,
        color: current.color,
        lineHeight: 1.25,
      })
    }

    // Combine all elements for this page
    elements.push(...mergedSpans)

    pages.push({
      pageNumber: pageNum,
      width: pageWidth,
      height: pageHeight,
      elements,
    })

    page.cleanup()
  }

  // 3. Detect Headers & Footers across pages
  let header: { text: string; y: number } | undefined
  let footer: { text: string; y: number } | undefined

  if (pages.length > 0) {
    const topCandidates: Map<string, { count: number; y: number }> = new Map()
    const bottomCandidates: Map<string, { count: number; y: number }> = new Map()

    for (const page of pages) {
      const topLimit = page.height * 0.1
      const bottomLimit = page.height * 0.9

      for (const el of page.elements) {
        if (el.type !== 'text') continue
        const trimmed = el.text.trim()
        if (!trimmed || trimmed.length < 2) continue

        if (el.y <= topLimit) {
          const entry = topCandidates.get(trimmed) || { count: 0, y: el.y }
          entry.count++
          topCandidates.set(trimmed, entry)
        } else if (el.y >= bottomLimit) {
          // Normalize page number strings like "Page 1 of 5", "1", "- 1 -"
          const normalized = /^(page\s*\d+|\d+|-\s*\d+\s*-)/i.test(trimmed) ? 'PAGE_NUM' : trimmed
          const entry = bottomCandidates.get(normalized) || { count: 0, y: el.y }
          entry.count++
          bottomCandidates.set(normalized, entry)
        }
      }
    }

    // Pick candidate with highest frequency
    for (const [text, entry] of Array.from(topCandidates.entries())) {
      if (entry.count >= Math.max(1, Math.ceil(pages.length / 2))) {
        header = { text, y: entry.y }
        break
      }
    }

    for (const [text, entry] of Array.from(bottomCandidates.entries())) {
      if (entry.count >= Math.max(1, Math.ceil(pages.length / 2))) {
        footer = { text: text === 'PAGE_NUM' ? 'Page 1' : text, y: entry.y }
        break
      }
    }
  }

  // 4. Generate Pixel-Perfect HTML Representation
  const cleanTitle = (fileName || 'Converted Document').replace(/\.pdf$/i, '').trim()

  const html = buildPixelPerfectHtml(pages, cleanTitle, header, footer)

  return {
    pages,
    header,
    footer,
    title: cleanTitle,
    html,
  }
}

/**
 * Reconstructs the document as positioned HTML where every element
 * has exact position: absolute; left: Xpx; top: Ypx; width: Wpx; height: Hpx.
 * Also embeds the structured JSON in data-pdf-payload attribute.
 */
export function buildPixelPerfectHtml(
  pages: PdfPageData[],
  title: string,
  header?: { text: string; y: number },
  footer?: { text: string; y: number }
): string {
  const payloadJson = escapeHtml(JSON.stringify({ pages, header, footer, title }))

  const pagesHtml = pages
    .map((p) => {
      const elementsHtml = p.elements
        .map((el) => {
          if (el.type === 'text') {
            const fontStyleStr = el.fontStyle === 'italic' ? 'font-style:italic;' : ''
            const textDecStr = el.textDecoration ? `text-decoration:${el.textDecoration};` : ''
            const letterSpaceStr = el.letterSpacing ? `letter-spacing:${el.letterSpacing}px;` : ''
            return `<div class="lpdf-pdf-span" style="position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;font-family:${el.fontFamily};font-size:${el.fontSize}px;font-weight:${el.fontWeight};color:${el.color};line-height:${el.lineHeight || 1.25};${fontStyleStr}${textDecStr}${letterSpaceStr}white-space:pre-wrap;pointer-events:all;box-sizing:border-box;">${escapeHtml(el.text)}</div>`
          } else if (el.type === 'image') {
            return `<img class="lpdf-pdf-img" src="${el.src}" style="position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;object-fit:fill;pointer-events:none;" alt="" />`
          } else if (el.type === 'rect') {
            const fillStyle = el.fill ? `background:${el.fill};` : ''
            const borderStyle = el.stroke ? `border:${el.strokeWidth || 1}px solid ${el.stroke};` : ''
            return `<div class="lpdf-pdf-rect" style="position:absolute;left:${el.x}px;top:${el.y}px;width:${el.w}px;height:${el.h}px;${fillStyle}${borderStyle}pointer-events:none;box-sizing:border-box;"></div>`
          }
          return ''
        })
        .join('\n')

      return `
    <div class="lpdf-pdf-page" data-page="${p.pageNumber}" style="position:relative;width:${p.width}px;height:${p.height}px;background:#ffffff;box-shadow:0 2px 12px rgba(0,0,0,0.35);margin:0 auto 20px;overflow:hidden;flex-shrink:0;">
      ${elementsHtml}
    </div>`
    })
    .join('\n')

  return `<div class="lpdf-pdf-pages" data-lpdf-source="pdf" data-pdf-payload="${payloadJson}" style="display:flex;flex-direction:column;align-items:center;padding:24px 0;">\n${pagesHtml}\n</div>`
}
