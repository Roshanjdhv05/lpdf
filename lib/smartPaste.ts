/**
 * smartPaste.ts
 * Custom TipTap extension that intercepts paste events and preserves
 * the full structure from the clipboard HTML:
 *   - Headings (h1–h6)
 *   - Paragraphs
 *   - Bold, italic, underline, strikethrough, inline code
 *   - Bullet lists, ordered lists (nested too)
 *   - Blockquotes
 *   - Code blocks (pre > code)
 *   - Horizontal rules
 *   - Tables (thead/tbody, th/td)
 *   - Links (href preserved)
 *   - Text alignment (style="text-align:…")
 *
 * Strategy: take clipboardData HTML → clean it → let TipTap's own
 * parseHTML handle it. TipTap already knows how to parse all standard
 * HTML nodes because every extension registers its own parseHTML rules.
 * The only thing we need to do is:
 *   1. Strip junk wrappers Google Docs / Word add ( docs-internal-guid,
 *      o:p, w:*, mso-* styles, etc.)
 *   2. Normalize list items so TipTap's list parser picks them up
 *   3. Pass the clean HTML to editor.commands.insertContent()
 *      which runs it through the full ProseMirror parser.
 */

import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from '@tiptap/pm/state'

export const SmartPaste = Extension.create({
  name: 'smartPaste',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('smartPaste'),
        props: {
          handlePaste(view, event) {
            const clipData = event.clipboardData
            if (!clipData) return false

            // If there's no HTML in clipboard, let TipTap handle plain text
            const html = clipData.getData('text/html')
            if (!html || html.trim() === '') return false

            // Clean and normalise the HTML
            const cleaned = cleanClipboardHTML(html)
            if (!cleaned) return false

            // Insert via TipTap — this triggers all parseHTML rules on
            // every registered extension (headings, lists, tables, etc.)
            const { editor } = view as any
            if (editor) {
              editor.commands.insertContent(cleaned, {
                parseOptions: { preserveWhitespace: 'full' },
              })
              return true
            }
            return false
          },
        },
      }),
    ]
  },
})

/* ─────────────────────────────────────────────────────────────
   HTML cleaner — strips junk, normalises structure
───────────────────────────────────────────────────────────── */

function cleanClipboardHTML(raw: string): string {
  // Parse in a sandboxed div
  const parser = new DOMParser()
  const doc = parser.parseFromString(raw, 'text/html')
  const body = doc.body

  // 1. Remove script / style / meta / comments and other noise
  const junkTags = ['script', 'style', 'meta', 'link', 'head',
    'xml', 'o\\:p', 'w\\:sdt', 'w\\:sdtContent']
  junkTags.forEach(tag => {
    body.querySelectorAll(tag).forEach(el => el.remove())
  })

  // 2. Remove Google Docs outer wrapper spans (they add a docs-internal-guid span)
  body.querySelectorAll('b[id^="docs-internal"]').forEach(el => {
    el.replaceWith(...Array.from(el.childNodes))
  })

  // 3. Unwrap meaningless wrapper divs/spans that only carry MSO or GDocs styles
  //    but keep their children
  body.querySelectorAll('span, div').forEach(el => {
    const style = el.getAttribute('style') || ''
    const cls = el.getAttribute('class') || ''
    // MSO / Google Docs noise classes
    const isMSOJunk = /mso-|MsoNormal|MsoListParagraph/.test(cls)
    const isGDocsJunk = /font-size\s*:\s*[\d.]+pt/.test(style) && el.tagName === 'SPAN' && el.children.length === 0
    if (isMSOJunk && el.tagName === 'DIV') {
      el.replaceWith(...Array.from(el.childNodes))
    } else if (isGDocsJunk) {
      // keep the text, strip the span
      el.replaceWith(el.textContent || '')
    }
  })

  // 4. Normalise styles — keep only the ones TipTap cares about
  body.querySelectorAll('[style]').forEach(el => {
    const original = el.getAttribute('style') || ''
    const kept: string[] = []

    // text-align
    const align = original.match(/text-align\s*:\s*(left|center|right|justify)/i)
    if (align) kept.push(`text-align:${align[1]}`)

    // font-weight bold → let TipTap's Bold parseHTML handle <b>/<strong>
    // We just strip everything else
    if (kept.length) {
      el.setAttribute('style', kept.join(';'))
    } else {
      el.removeAttribute('style')
    }
  })

  // 5. Remove all class attributes (we don't want foreign CSS classes)
  body.querySelectorAll('[class]').forEach(el => el.removeAttribute('class'))

  // 6. Fix Google Docs lists — GDocs encodes lists as divs with
  //    margin-left instead of real <ul>/<ol>/<li>. We detect the
  //    list bullet characters and rebuild real lists.
  fixGoogleDocsList(body)

  // 7. Fix Microsoft Word lists — Word wraps list items in <p class="MsoListParagraph">
  fixWordList(body)

  // 8. Strip empty paragraphs/spans that add blank lines
  body.querySelectorAll('p, span').forEach(el => {
    if (el.innerHTML.trim() === '' || el.innerHTML === '&nbsp;' || el.innerHTML === ' ') {
      el.remove()
    }
  })

  // 9. Collapse multiple <br> into a single one
  body.querySelectorAll('br + br').forEach(br => br.remove())

  // Return the cleaned inner HTML
  return body.innerHTML.trim()
}

/* ─────────────────────────────────────────────────────────────
   Google Docs list fixer
   GDocs renders lists as divs with a leading "● " or "1. " text
   We detect these and rebuild proper <ul>/<li> or <ol>/<li>
───────────────────────────────────────────────────────────── */

function fixGoogleDocsList(body: HTMLElement) {
  // Google Docs uses <li> inside a <ul>/<ol> in modern paste,
  // but older versions use styled divs. If <ul>/<ol> already
  // exists, TipTap handles them. We only need to handle the
  // div-based fallback, which is rare in modern browsers.
  // So this is a lightweight fallback — real structure is handled
  // by TipTap's native parseHTML.

  // If GDocs already gave us proper <ul>/<ol>, nothing to do.
  const hasProperLists = body.querySelectorAll('ul, ol').length > 0
  if (hasProperLists) return

  // Look for divs that start with bullet chars
  const divs = Array.from(body.querySelectorAll('div'))
  let currentList: HTMLElement | null = null
  let currentListType: 'ul' | 'ol' | null = null

  divs.forEach(div => {
    const text = div.textContent || ''
    const isBullet = /^[●•·◦▪▸‣\-–]\s/.test(text.trim())
    const isOrdered = /^\d+[.)]\s/.test(text.trim())

    if (isBullet || isOrdered) {
      const listType = isBullet ? 'ul' : 'ol'
      if (!currentList || currentListType !== listType) {
        currentList = body.ownerDocument.createElement(listType)
        currentListType = listType
        div.parentNode?.insertBefore(currentList, div)
      }
      const li = body.ownerDocument.createElement('li')
      // Strip the bullet char from the text
      li.innerHTML = div.innerHTML.replace(/^[●•·◦▪▸‣\-–\d.)\s]+/, '')
      currentList.appendChild(li)
      div.remove()
    } else {
      currentList = null
      currentListType = null
    }
  })
}

/* ─────────────────────────────────────────────────────────────
   Microsoft Word list fixer
   Word pastes list items as <p class="MsoListParagraph"> with
   a leading ·/1. in a separate <span>
───────────────────────────────────────────────────────────── */

function fixWordList(body: HTMLElement) {
  // Word gives us <p style="mso-list:..."> patterns
  // After we stripped classes, look for paragraphs whose first
  // child span is just a bullet character
  const paras = Array.from(body.querySelectorAll('p'))
  let currentList: HTMLElement | null = null
  let currentListType: 'ul' | 'ol' | null = null

  paras.forEach(p => {
    const firstSpan = p.querySelector('span')
    const firstText = firstSpan?.textContent?.trim() || ''
    const isBullet = /^[●•·◦▪▸‣\-–]$/.test(firstText)
    const isOrdered = /^\d+[.)]$/.test(firstText)

    if (isBullet || isOrdered) {
      const listType = isBullet ? 'ul' : 'ol'
      if (!currentList || currentListType !== listType) {
        currentList = body.ownerDocument.createElement(listType)
        currentListType = listType
        p.parentNode?.insertBefore(currentList, p)
      }
      // Remove the leading bullet span
      if (firstSpan) firstSpan.remove()
      const li = body.ownerDocument.createElement('li')
      li.innerHTML = p.innerHTML
      currentList.appendChild(li)
      p.remove()
    } else {
      currentList = null
      currentListType = null
    }
  })
}
