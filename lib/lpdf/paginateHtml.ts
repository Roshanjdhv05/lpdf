export interface PaginatedLpdfPage {
  pageNumber: number
  html: string
  bodyHtml: string
  text: string
  width: number
  height: number
  isRawPdfPage?: boolean
}

const A4_W = 794
const A4_H = 1123
const MARGIN_X = 96
const MARGIN_TOP = 96
const MARGIN_BOTTOM = 96
const BODY_W = A4_W - MARGIN_X * 2 // 602px
const BODY_MAX_H = A4_H - MARGIN_TOP - MARGIN_BOTTOM - 16 // 915px usable content height

function wrapWithHeaderFooter(bodyHtml: string, headerHtml: string, footerHtml: string, pageNum: number): string {
  return `
    ${headerHtml ? `<div class="lpdf-doc-header">${headerHtml}</div>` : ''}
    <div class="lpdf-doc-body">${bodyHtml}</div>
    ${footerHtml ? `<div class="lpdf-doc-footer">${footerHtml}</div>` : ''}
    <div class="lpdf-doc-pagenum">${pageNum}</div>
  `
}

/**
 * Splits an HTML-based .lpdf document into discrete A4 pages.
 * - If the document already contains `.lpdf-pdf-page` elements (converted PDFs),
 *   each element becomes its own page preserving exact dimensions.
 * - Otherwise, measures top-level blocks inside an off-screen A4 container
 *   (splitting long lists/tables/paragraphs) into separate 794x1123 pages.
 */
export async function paginateLpdfHtml(rawText: string): Promise<PaginatedLpdfPage[]> {
  const parser = new DOMParser()
  const parsed = parser.parseFromString(rawText, 'text/html')

  // 1. Check for pre-paginated PDF-sourced `.lpdf-pdf-page` elements
  const pdfPageEls = Array.from(parsed.querySelectorAll('.lpdf-pdf-page'))
  if (pdfPageEls.length > 0) {
    return pdfPageEls.map((el, idx) => {
      const style = el.getAttribute('style') || ''
      const wMatch = style.match(/width:\s*([\d.]+)px/i)
      const hMatch = style.match(/height:\s*([\d.]+)px/i)
      const width = wMatch ? Math.round(parseFloat(wMatch[1])) : A4_W
      const height = hMatch ? Math.round(parseFloat(hMatch[1])) : A4_H
      return {
        pageNumber: idx + 1,
        html: el.outerHTML,
        bodyHtml: el.outerHTML,
        text: (el.textContent || '').trim(),
        width,
        height,
        isRawPdfPage: true,
      }
    })
  }

  // 2. Extract body, header, footer from LivePDF snapshot or generic HTML
  const headerEl = parsed.querySelector('.doc-header')
  const footerEl = parsed.querySelector('.doc-footer')
  const headerHtml = headerEl ? headerEl.innerHTML : ''
  const footerHtml = footerEl ? footerEl.innerHTML : ''

  const bodyContainer =
    parsed.querySelector('#lpdf-body') ||
    parsed.querySelector('.doc-body') ||
    parsed.body

  // Strip any script/style tags from body content
  bodyContainer.querySelectorAll('script, style').forEach((n) => n.remove())

  const rawChildren = Array.from(bodyContainer.childNodes).filter((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      return Boolean(node.textContent?.trim())
    }
    return node.nodeType === Node.ELEMENT_NODE
  })

  if (rawChildren.length === 0) {
    const emptyBody = '<p style="color:#9ca3af;font-style:italic">Empty document</p>'
    return [
      {
        pageNumber: 1,
        html: wrapWithHeaderFooter(emptyBody, headerHtml, footerHtml, 1),
        bodyHtml: emptyBody,
        text: '',
        width: A4_W,
        height: A4_H,
      },
    ]
  }

  // Wait briefly for embedded data-URI images to decode so height measurements are accurate
  const imgs = Array.from(bodyContainer.querySelectorAll('img'))
  if (imgs.length > 0) {
    await Promise.all(
      imgs.map(
        (img) =>
          new Promise<void>((resolve) => {
            const temp = new Image()
            temp.onload = () => resolve()
            temp.onerror = () => resolve()
            temp.src = img.getAttribute('src') || ''
            setTimeout(resolve, 400)
          })
      )
    )
  }

  // Build hidden measurement host matching `.lpdf-viewer-doc` CSS
  const host = document.createElement('div')
  host.className = 'lpdf-viewer-doc'
  host.style.position = 'fixed'
  host.style.left = '-99999px'
  host.style.top = '0'
  host.style.width = `${BODY_W}px`
  host.style.visibility = 'hidden'
  host.style.pointerEvents = 'none'
  host.style.fontFamily = "Calibri, 'Segoe UI', Arial, sans-serif"
  host.style.fontSize = '11pt'
  host.style.lineHeight = '1.5'

  const styleTag = document.createElement('style')
  styleTag.textContent = `
    .lpdf-measure-root h1 { font-size: 20pt; font-weight: 700; margin: 0 0 8pt; line-height: 1.15; }
    .lpdf-measure-root h2 { font-size: 15pt; font-weight: 700; margin: 12pt 0 4pt; }
    .lpdf-measure-root h3 { font-size: 12pt; font-weight: 700; margin: 8pt 0 3pt; }
    .lpdf-measure-root p { margin: 0 0 8pt; }
    .lpdf-measure-root ul, .lpdf-measure-root ol { margin: 4pt 0 8pt 20pt; }
    .lpdf-measure-root li { margin-bottom: 2pt; }
    .lpdf-measure-root table { border-collapse: collapse; width: 100%; margin: 8pt 0; }
    .lpdf-measure-root th, .lpdf-measure-root td { border: 1px solid #cbd5e1; padding: 6px 8px; }
    .lpdf-measure-root img { max-width: 100%; display: block; }
  `
  host.appendChild(styleTag)

  const measureBox = document.createElement('div')
  measureBox.className = 'lpdf-measure-root'
  measureBox.style.width = `${BODY_W}px`
  host.appendChild(measureBox)
  document.body.appendChild(host)

  const pages: PaginatedLpdfPage[] = []

  const flushPage = () => {
    const htmlContent = measureBox.innerHTML.trim()
    if (!htmlContent) return
    const pageNum = pages.length + 1
    pages.push({
      pageNumber: pageNum,
      html: wrapWithHeaderFooter(htmlContent, headerHtml, footerHtml, pageNum),
      bodyHtml: htmlContent,
      text: (measureBox.textContent || '').trim(),
      width: A4_W,
      height: A4_H,
    })
    measureBox.innerHTML = ''
  }

  const exceedsPage = () => measureBox.scrollHeight > BODY_MAX_H

  const appendBlockWithSplitting = (node: Node) => {
    const clone = node.cloneNode(true)
    if (clone.nodeType === Node.TEXT_NODE) {
      const p = document.createElement('p')
      p.textContent = clone.textContent || ''
      appendBlockWithSplitting(p)
      return
    }

    const el = clone as HTMLElement

    // Honor explicit page break markers
    const styleAttr = el.getAttribute('style') || ''
    if (
      /page-break-before\s*:\s*always/i.test(styleAttr) ||
      /break-before\s*:\s*page/i.test(styleAttr) ||
      el.classList.contains('page-break') ||
      el.dataset.type === 'page-break'
    ) {
      flushPage()
    }

    measureBox.appendChild(el)
    if (!exceedsPage()) return

    // If current page already had earlier blocks, move this block to next page and test there
    if (measureBox.children.length > 1) {
      measureBox.removeChild(el)
      flushPage()
      measureBox.appendChild(el)
      if (!exceedsPage()) return
    }

    // Single block itself exceeds BODY_MAX_H: attempt container-level split
    const tag = el.tagName
    if (tag === 'UL' || tag === 'OL') {
      const items = Array.from(el.children)
      if (items.length > 1) {
        measureBox.removeChild(el)
        let currentList = document.createElement(tag.toLowerCase()) as HTMLElement
        el.getAttributeNames().forEach((attr) => currentList.setAttribute(attr, el.getAttribute(attr) || ''))
        measureBox.appendChild(currentList)

        for (const li of items) {
          currentList.appendChild(li.cloneNode(true))
          if (exceedsPage() && currentList.children.length > 1) {
            currentList.removeChild(currentList.lastChild!)
            flushPage()
            currentList = document.createElement(tag.toLowerCase()) as HTMLElement
            el.getAttributeNames().forEach((attr) => currentList.setAttribute(attr, el.getAttribute(attr) || ''))
            measureBox.appendChild(currentList)
            currentList.appendChild(li.cloneNode(true))
          }
        }
        return
      }
    }

    if (tag === 'TABLE') {
      const thead = el.querySelector('thead')
      const rows = Array.from(el.querySelectorAll('tbody tr, :scope > tr'))
      if (rows.length > 1) {
        measureBox.removeChild(el)
        const makeTable = () => {
          const t = document.createElement('table')
          el.getAttributeNames().forEach((attr) => t.setAttribute(attr, el.getAttribute(attr) || ''))
          if (thead) t.appendChild(thead.cloneNode(true))
          const tb = document.createElement('tbody')
          t.appendChild(tb)
          measureBox.appendChild(t)
          return tb
        }
        let tbody = makeTable()
        for (const row of rows) {
          tbody.appendChild(row.cloneNode(true))
          if (exceedsPage() && tbody.children.length > 1) {
            tbody.removeChild(tbody.lastChild!)
            flushPage()
            tbody = makeTable()
            tbody.appendChild(row.cloneNode(true))
          }
        }
        return
      }
    }

    if (tag === 'DIV' && el.children.length > 1) {
      const subChildren = Array.from(el.childNodes)
      measureBox.removeChild(el)
      for (const sub of subChildren) {
        if (sub.nodeType === Node.TEXT_NODE && !sub.textContent?.trim()) continue
        appendBlockWithSplitting(sub)
      }
      return
    }

    // Long paragraph with plain text -> split by words
    if ((tag === 'P' || tag === 'DIV') && el.children.length === 0 && (el.textContent || '').trim().length > 80) {
      const words = (el.textContent || '').trim().split(/\s+/)
      measureBox.removeChild(el)
      let p = document.createElement('p')
      p.setAttribute('style', styleAttr)
      measureBox.appendChild(p)
      let buffer = ''
      for (const word of words) {
        const next = buffer ? `${buffer} ${word}` : word
        p.textContent = next
        if (exceedsPage() && buffer) {
          p.textContent = buffer
          flushPage()
          p = document.createElement('p')
          p.setAttribute('style', styleAttr)
          measureBox.appendChild(p)
          p.textContent = word
          buffer = word
        } else {
          buffer = next
        }
      }
    }
  }

  try {
    for (const child of rawChildren) {
      appendBlockWithSplitting(child)
    }
    flushPage()
  } finally {
    document.body.removeChild(host)
  }

  if (pages.length === 0) {
    return [
      {
        pageNumber: 1,
        html: wrapWithHeaderFooter(bodyContainer.innerHTML, headerHtml, footerHtml, 1),
        bodyHtml: bodyContainer.innerHTML,
        text: (bodyContainer.textContent || '').trim(),
        width: A4_W,
        height: A4_H,
      },
    ]
  }

  return pages
}
