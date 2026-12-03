'use client'
import { useState } from 'react'
import type { Editor } from '@tiptap/react'

export type HomeDialogType = 'font' | 'paragraph' | 'borders' | 'styles' | null

export interface StyleDef {
  id: string
  label: string
  heading: number | null
  builtIn?: boolean
  fontFamily?: string
  fontSize?: string
  color?: string
  bold?: boolean
  italic?: boolean
  underline?: boolean
  blockStyle?: string
}

export const BUILTIN_STYLES: StyleDef[] = [
  { id: 'normal', label: 'Normal', heading: null, builtIn: true, fontFamily: 'Calibri', fontSize: '11', color: '#1f1f1f' },
  { id: 'no-spacing', label: 'No Spacing', heading: null, builtIn: true, fontFamily: 'Calibri', fontSize: '11', color: '#1f1f1f', blockStyle: 'margin: 0; line-height: 1.15;' },
  { id: 'title', label: 'Title', heading: 1, builtIn: true, fontFamily: 'Calibri Light', fontSize: '26', color: '#1a1a2e', bold: true },
  { id: 'subtitle', label: 'Subtitle', heading: 2, builtIn: true, fontFamily: 'Calibri', fontSize: '15', color: '#5f6b7a', italic: true },
  { id: 'h1', label: 'Heading 1', heading: 1, builtIn: true, fontSize: '20', color: '#1f3864', bold: true },
  { id: 'h2', label: 'Heading 2', heading: 2, builtIn: true, fontSize: '16', color: '#2b579a', bold: true },
  { id: 'h3', label: 'Heading 3', heading: 3, builtIn: true, fontSize: '13', color: '#374151', bold: true },
  { id: 'h4', label: 'Heading 4', heading: 4, builtIn: true, fontSize: '11', color: '#2b579a', bold: true, italic: true },
  { id: 'h5', label: 'Heading 5', heading: 5, builtIn: true, fontSize: '11', color: '#2b579a' },
  { id: 'h6', label: 'Heading 6', heading: 6, builtIn: true, fontSize: '10.5', color: '#1f3864', italic: true },
  { id: 'h7', label: 'Heading 7', heading: 6, builtIn: true, fontSize: '10', color: '#374151', italic: true },
  { id: 'h8', label: 'Heading 8', heading: 6, builtIn: true, fontSize: '10', color: '#555' },
  { id: 'h9', label: 'Heading 9', heading: 6, builtIn: true, fontSize: '9.5', color: '#666', italic: true },
  { id: 'list-para', label: 'List Paragraph', heading: null, builtIn: true, blockStyle: 'margin-left: 36px; margin-bottom: 6pt;' },
  { id: 'quote', label: 'Quote', heading: null, builtIn: true, italic: true, color: '#555555', blockStyle: 'border-left: 3px solid #2b579a; padding-left: 12pt; margin: 8pt 0;' },
  { id: 'intense-quote', label: 'Intense Quote', heading: null, builtIn: true, bold: true, italic: true, color: '#2b579a', blockStyle: 'border-top: 1px solid #2b579a; border-bottom: 1px solid #2b579a; padding: 8pt 16pt; margin: 10pt 0; text-align: center;' },
  { id: 'emphasis', label: 'Emphasis', heading: null, builtIn: true, italic: true },
  { id: 'intense-emphasis', label: 'Intense Emphasis', heading: null, builtIn: true, bold: true, italic: true, color: '#2b579a' },
  { id: 'strong', label: 'Strong', heading: null, builtIn: true, bold: true },
  { id: 'book-title', label: 'Book Title', heading: null, builtIn: true, bold: true, italic: true, fontSize: '12', color: '#1f3864' },
  { id: 'caption', label: 'Caption', heading: null, builtIn: true, italic: true, fontSize: '9.5', color: '#44546a' },
  { id: 'subtle-ref', label: 'Subtle Reference', heading: null, builtIn: true, fontSize: '10', color: '#5a5a5a' },
  { id: 'intense-ref', label: 'Intense Reference', heading: null, builtIn: true, bold: true, fontSize: '10', color: '#2b579a', underline: true },
  { id: 'toc-heading', label: 'TOC Heading', heading: 1, builtIn: true, fontSize: '16', color: '#2b579a', bold: true },
]

export function applyStyleToEditor(editor: Editor, style: StyleDef) {
  const chain = editor.chain().focus()
  if (style.heading) {
    chain.setHeading({ level: style.heading as 1 | 2 | 3 | 4 | 5 | 6 })
  } else {
    chain.setParagraph()
  }
  if (style.fontFamily) (chain as any).setFontFamily(style.fontFamily)
  if (style.fontSize) (chain as any).setFontSize(style.fontSize)
  if (style.color) chain.setColor(style.color)
  if (style.bold) chain.setBold()
  if (style.italic) chain.setItalic()
  if (style.underline) chain.setUnderline()
  if (style.blockStyle) {
    const targetType = style.heading ? 'heading' : 'paragraph'
    chain.updateAttributes(targetType, { style: style.blockStyle, dataStyleName: style.label })
  } else {
    const targetType = style.heading ? 'heading' : 'paragraph'
    chain.updateAttributes(targetType, { dataStyleName: style.label })
  }
  chain.run()
}

export function mergeInlineStyle(existing: string | null | undefined, updates: Record<string, string | null>): string {
  const map = new Map<string, string>()
  if (existing) {
    existing.split(';').forEach(part => {
      const idx = part.indexOf(':')
      if (idx > 0) {
        const k = part.slice(0, idx).trim().toLowerCase()
        const v = part.slice(idx + 1).trim()
        if (k && v) map.set(k, v)
      }
    })
  }
  for (const [k, v] of Object.entries(updates)) {
    const key = k.toLowerCase()
    if (v === null || v === '') map.delete(key)
    else map.set(key, v)
  }
  return Array.from(map.entries()).map(([k, v]) => `${k}: ${v}`).join('; ')
}

export function updateBlockStyles(editor: Editor, updates: Record<string, string | null>) {
  editor.chain().focus().command(({ tr, state }) => {
    const { from, to } = state.selection
    state.doc.nodesBetween(from, to, (node, pos) => {
      if (node.type.name === 'paragraph' || node.type.name === 'heading') {
        const nextStyle = mergeInlineStyle(node.attrs.style, updates)
        tr.setNodeMarkup(pos, undefined, { ...node.attrs, style: nextStyle || null })
      }
    })
    return true
  }).run()
}

interface HomeDialogsProps {
  editor: Editor
  activeDialog: HomeDialogType
  onClose: () => void
  customStyles: StyleDef[]
  setCustomStyles: React.Dispatch<React.SetStateAction<StyleDef[]>>
  onActiveStyleChange: (name: string) => void
}

export default function HomeDialogs({
  editor,
  activeDialog,
  onClose,
  customStyles,
  setCustomStyles,
  onActiveStyleChange,
}: HomeDialogsProps) {
  if (!activeDialog) return null

  return (
    <div
      onMouseDown={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.35)',
        zIndex: 100000,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Segoe UI', system-ui, sans-serif",
      }}
    >
      <div
        onMouseDown={e => e.stopPropagation()}
        style={{
          background: '#fff',
          borderRadius: 8,
          boxShadow: '0 20px 50px rgba(0,0,0,0.28)',
          border: '1px solid #cbd5e1',
          width: activeDialog === 'styles' ? 520 : 480,
          maxWidth: '94vw',
          maxHeight: '88vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {activeDialog === 'font' && <FontDialogContent editor={editor} onClose={onClose} />}
        {activeDialog === 'paragraph' && <ParagraphDialogContent editor={editor} onClose={onClose} />}
        {activeDialog === 'borders' && <BordersShadingDialogContent editor={editor} onClose={onClose} />}
        {activeDialog === 'styles' && (
          <StylesDialogContent
            editor={editor}
            onClose={onClose}
            customStyles={customStyles}
            setCustomStyles={setCustomStyles}
            onActiveStyleChange={onActiveStyleChange}
          />
        )}
      </div>
    </div>
  )
}

/* ─── Font Dialog ─── */
function FontDialogContent({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const attrs = editor.getAttributes('textStyle') || {}
  const [tab, setTab] = useState<'font' | 'advanced'>('font')
  const [font, setFont] = useState(attrs.fontFamily || 'Calibri')
  const [size, setSize] = useState(attrs.fontSize || '11')
  const [color, setColor] = useState(attrs.color || '#000000')
  const [bold, setBold] = useState(editor.isActive('bold'))
  const [italic, setItalic] = useState(editor.isActive('italic'))
  const [underline, setUnderline] = useState<'none' | 'solid' | 'double' | 'dotted' | 'dashed' | 'wavy'>(
    editor.isActive('underline') ? 'solid' : 'none'
  )
  const [strike, setStrike] = useState(editor.isActive('strike'))
  const [sub, setSub] = useState(editor.isActive('subscript'))
  const [sup, setSup] = useState(editor.isActive('superscript'))
  const [effect, setEffect] = useState<'none' | 'outline' | 'shadow' | 'glow' | 'reflection'>('none')
  const [charSpacing, setCharSpacing] = useState('0')
  const [textPos, setTextPos] = useState('0')
  const [kerning, setKerning] = useState(true)
  const [numStyle, setNumStyle] = useState('normal')
  const [ligatures, setLigatures] = useState('normal')

  const effectCss =
    effect === 'outline' ? '-webkit-text-stroke: 0.6px #1f3864; color: transparent;'
    : effect === 'shadow' ? 'text-shadow: 1.5px 1.5px 3px rgba(0,0,0,0.35);'
    : effect === 'glow' ? 'text-shadow: 0 0 8px rgba(26,115,232,0.75);'
    : effect === 'reflection' ? 'text-shadow: 0 12px 4px rgba(0,0,0,0.18);'
    : ''

  function apply() {
    const chain = editor.chain().focus() as any
    chain.setFontFamily(font).setFontSize(size).setColor(color)
    if (bold !== editor.isActive('bold')) chain.toggleBold()
    if (italic !== editor.isActive('italic')) chain.toggleItalic()
    if (strike !== editor.isActive('strike')) chain.toggleStrike()
    if (sub && !editor.isActive('subscript')) chain.toggleSubscript()
    if (!sub && editor.isActive('subscript')) chain.toggleSubscript()
    if (sup && !editor.isActive('superscript')) chain.toggleSuperscript()
    if (!sup && editor.isActive('superscript')) chain.toggleSuperscript()

    if (underline === 'none') {
      if (editor.isActive('underline')) chain.toggleUnderline()
      chain.setUnderlineVariant?.(null)
    } else {
      if (!editor.isActive('underline')) chain.toggleUnderline()
      chain.setUnderlineVariant?.(underline)
    }

    const advParts: string[] = []
    if (effectCss) advParts.push(effectCss)
    if (Number(charSpacing) !== 0) advParts.push(`letter-spacing: ${charSpacing}pt;`)
    if (Number(textPos) !== 0) advParts.push(`position: relative; top: ${-Number(textPos)}pt;`)
    if (!kerning) advParts.push('font-kerning: none;')
    if (numStyle !== 'normal') advParts.push(`font-variant-numeric: ${numStyle};`)
    if (ligatures !== 'normal') advParts.push(`font-variant-ligatures: ${ligatures};`)

    chain.setTextEffectStyle?.(advParts.length ? advParts.join(' ') : null)
    chain.run()
    onClose()
  }

  function setDefault() {
    if (typeof window !== 'undefined') {
      localStorage.setItem('livepdf_default_font', JSON.stringify({ font, size, color }))
    }
    apply()
  }

  return (
    <>
      <DialogHeader title="Font" onClose={onClose} />
      <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', padding: '0 16px', gap: 16 }}>
        <TabBtn active={tab === 'font'} onClick={() => setTab('font')}>Font</TabBtn>
        <TabBtn active={tab === 'advanced'} onClick={() => setTab('advanced')}>Advanced</TabBtn>
      </div>
      <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tab === 'font' ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 10 }}>
              <Field label="Font Family">
                <select value={font} onChange={e => setFont(e.target.value)} style={inputStyle}>
                  {['Calibri', 'Arial', 'Times New Roman', 'Georgia', 'Verdana', 'Segoe UI', 'Cambria', 'Garamond', 'Consolas', 'Courier New'].map(f => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </Field>
              <Field label="Size (pt)">
                <input type="number" min={6} max={144} value={size} onChange={e => setSize(e.target.value)} style={inputStyle} />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Font Color">
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="color" value={color} onChange={e => setColor(e.target.value)} style={{ width: 34, height: 28, padding: 0, border: '1px solid #cbd5e1' }} />
                  <input type="text" value={color} onChange={e => setColor(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
                </div>
              </Field>
              <Field label="Underline Style">
                <select value={underline} onChange={e => setUnderline(e.target.value as any)} style={inputStyle}>
                  <option value="none">None</option>
                  <option value="solid">Single</option>
                  <option value="double">Double</option>
                  <option value="dotted">Dotted</option>
                  <option value="dashed">Dashed</option>
                  <option value="wavy">Wavy</option>
                </select>
              </Field>
            </div>

            <Field label="Style & Effects">
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12 }}>
                <label style={chkLabel}><input type="checkbox" checked={bold} onChange={e => setBold(e.target.checked)} /> Bold</label>
                <label style={chkLabel}><input type="checkbox" checked={italic} onChange={e => setItalic(e.target.checked)} /> Italic</label>
                <label style={chkLabel}><input type="checkbox" checked={strike} onChange={e => setStrike(e.target.checked)} /> Strikethrough</label>
                <label style={chkLabel}><input type="checkbox" checked={sub} onChange={e => { setSub(e.target.checked); if (e.target.checked) setSup(false) }} /> Subscript</label>
                <label style={chkLabel}><input type="checkbox" checked={sup} onChange={e => { setSup(e.target.checked); if (e.target.checked) setSub(false) }} /> Superscript</label>
              </div>
            </Field>

            <Field label="Text Effects">
              <select value={effect} onChange={e => setEffect(e.target.value as any)} style={inputStyle}>
                <option value="none">None</option>
                <option value="shadow">Text Shadow</option>
                <option value="outline">Text Outline</option>
                <option value="glow">Glow</option>
                <option value="reflection">Reflection</option>
              </select>
            </Field>
          </>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Character Spacing (pt)">
                <input type="number" step="0.5" min={-5} max={20} value={charSpacing} onChange={e => setCharSpacing(e.target.value)} style={inputStyle} />
              </Field>
              <Field label="Text Position (+Raised / -Lowered pt)">
                <input type="number" step="0.5" min={-20} max={20} value={textPos} onChange={e => setTextPos(e.target.value)} style={inputStyle} />
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Number Styles">
                <select value={numStyle} onChange={e => setNumStyle(e.target.value)} style={inputStyle}>
                  <option value="normal">Default</option>
                  <option value="lining-nums">Lining</option>
                  <option value="oldstyle-nums">Old-style</option>
                  <option value="tabular-nums">Tabular</option>
                  <option value="proportional-nums">Proportional</option>
                </select>
              </Field>
              <Field label="Ligatures">
                <select value={ligatures} onChange={e => setLigatures(e.target.value)} style={inputStyle}>
                  <option value="normal">Standard</option>
                  <option value="common-ligatures discretionary-ligatures">All Ligatures</option>
                  <option value="none">None</option>
                </select>
              </Field>
            </div>
            <label style={chkLabel}><input type="checkbox" checked={kerning} onChange={e => setKerning(e.target.checked)} /> Kerning for fonts</label>
          </>
        )}

        <div style={{ border: '1px solid #e2e8f0', borderRadius: 4, padding: 12, textAlign: 'center', background: '#f8fafc' }}>
          <div style={{ fontSize: 10, color: '#64748b', marginBottom: 4 }}>Preview</div>
          <span style={{
            fontFamily: font,
            fontSize: `${Math.min(28, Number(size) || 11)}pt`,
            color: effect === 'outline' ? 'transparent' : color,
            fontWeight: bold ? 700 : 400,
            fontStyle: italic ? 'italic' : 'normal',
            textDecoration: `${underline !== 'none' ? 'underline' : ''} ${strike ? 'line-through' : ''}`.trim() || 'none',
            textDecorationStyle: underline !== 'none' ? underline : undefined,
            letterSpacing: `${charSpacing}pt`,
            textShadow: effect === 'shadow' ? '1.5px 1.5px 3px rgba(0,0,0,0.35)' : effect === 'glow' ? '0 0 8px rgba(26,115,232,0.75)' : undefined,
            WebkitTextStroke: effect === 'outline' ? '0.6px #1f3864' : undefined,
          }}>
            LivePDF Typography Preview
          </span>
        </div>
      </div>
      <DialogFooter onCancel={onClose} onApply={apply} secondaryLabel="Set As Default" onSecondary={setDefault} />
    </>
  )
}

/* ─── Paragraph Dialog ─── */
function ParagraphDialogContent({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [tab, setTab] = useState<'indents' | 'breaks'>('indents')
  const [align, setAlign] = useState<'left' | 'center' | 'right' | 'justify'>('left')
  const [leftIndent, setLeftIndent] = useState('0')
  const [rightIndent, setRightIndent] = useState('0')
  const [specialIndent, setSpecialIndent] = useState<'none' | 'first' | 'hanging'>('none')
  const [specialVal, setSpecialVal] = useState('24')
  const [spaceBefore, setSpaceBefore] = useState('0')
  const [spaceAfter, setSpaceAfter] = useState('8')
  const [lineMode, setLineMode] = useState<'single' | '1.5' | 'double' | 'atleast' | 'exactly' | 'multiple'>('multiple')
  const [lineVal, setLineVal] = useState('1.15')
  const [tabStop, setTabStop] = useState('36')

  const [widowOrphan, setWidowOrphan] = useState(true)
  const [keepNext, setKeepNext] = useState(false)
  const [keepTogether, setKeepTogether] = useState(false)
  const [pageBreakBefore, setPageBreakBefore] = useState(false)

  function apply() {
    editor.chain().focus().setTextAlign(align).run()
    let lineHeight = '1.6'
    if (lineMode === 'single') lineHeight = '1.0'
    else if (lineMode === '1.5') lineHeight = '1.5'
    else if (lineMode === 'double') lineHeight = '2.0'
    else if (lineMode === 'multiple') lineHeight = lineVal || '1.15'
    else lineHeight = `${lineVal || '16'}pt`

    const updates: Record<string, string | null> = {
      'margin-left': Number(leftIndent) > 0 ? `${leftIndent}px` : null,
      'margin-right': Number(rightIndent) > 0 ? `${rightIndent}px` : null,
      'text-indent':
        specialIndent === 'first' ? `${specialVal}px`
        : specialIndent === 'hanging' ? `-${specialVal}px`
        : null,
      'margin-top': Number(spaceBefore) > 0 ? `${spaceBefore}pt` : null,
      'margin-bottom': `${spaceAfter || 0}pt`,
      'line-height': lineHeight,
      'tab-size': `${tabStop || 36}px`,
      'break-after': keepNext ? 'avoid' : null,
      'break-inside': keepTogether ? 'avoid' : null,
      'break-before': pageBreakBefore ? 'page' : null,
      'widows': widowOrphan ? '2' : '1',
      'orphans': widowOrphan ? '2' : '1',
    }
    if (specialIndent === 'hanging') {
      updates['padding-left'] = `${specialVal}px`
    }
    updateBlockStyles(editor, updates)
    onClose()
  }

  return (
    <>
      <DialogHeader title="Paragraph" onClose={onClose} />
      <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', padding: '0 16px', gap: 16 }}>
        <TabBtn active={tab === 'indents'} onClick={() => setTab('indents')}>Indents & Spacing</TabBtn>
        <TabBtn active={tab === 'breaks'} onClick={() => setTab('breaks')}>Line & Page Breaks</TabBtn>
      </div>
      <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {tab === 'indents' ? (
          <>
            <Field label="Alignment">
              <select value={align} onChange={e => setAlign(e.target.value as any)} style={inputStyle}>
                <option value="left">Left</option>
                <option value="center">Centered</option>
                <option value="right">Right</option>
                <option value="justify">Justified</option>
              </select>
            </Field>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Left Indentation (px)">
                <input type="number" min={0} max={240} value={leftIndent} onChange={e => setLeftIndent(e.target.value)} style={inputStyle} />
              </Field>
              <Field label="Right Indentation (px)">
                <input type="number" min={0} max={240} value={rightIndent} onChange={e => setRightIndent(e.target.value)} style={inputStyle} />
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Special Indentation">
                <select value={specialIndent} onChange={e => setSpecialIndent(e.target.value as any)} style={inputStyle}>
                  <option value="none">(none)</option>
                  <option value="first">First line</option>
                  <option value="hanging">Hanging</option>
                </select>
              </Field>
              <Field label="By (px)">
                <input type="number" min={0} max={120} disabled={specialIndent === 'none'} value={specialVal} onChange={e => setSpecialVal(e.target.value)} style={inputStyle} />
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Space Before (pt)">
                <input type="number" min={0} max={72} value={spaceBefore} onChange={e => setSpaceBefore(e.target.value)} style={inputStyle} />
              </Field>
              <Field label="Space After (pt)">
                <input type="number" min={0} max={72} value={spaceAfter} onChange={e => setSpaceAfter(e.target.value)} style={inputStyle} />
              </Field>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <Field label="Line Spacing">
                <select value={lineMode} onChange={e => setLineMode(e.target.value as any)} style={inputStyle}>
                  <option value="single">Single</option>
                  <option value="1.5">1.5 lines</option>
                  <option value="double">Double</option>
                  <option value="atleast">At least (pt)</option>
                  <option value="exactly">Exactly (pt)</option>
                  <option value="multiple">Multiple</option>
                </select>
              </Field>
              <Field label="At">
                <input type="number" step="0.05" min={0.5} max={100} value={lineVal} onChange={e => setLineVal(e.target.value)} style={inputStyle} />
              </Field>
            </div>
            <Field label="Default Tab Stops (px)">
              <input type="number" min={8} max={120} value={tabStop} onChange={e => setTabStop(e.target.value)} style={inputStyle} />
            </Field>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13 }}>
            <label style={chkLabel}><input type="checkbox" checked={widowOrphan} onChange={e => setWidowOrphan(e.target.checked)} /> Widow/Orphan control</label>
            <label style={chkLabel}><input type="checkbox" checked={keepNext} onChange={e => setKeepNext(e.target.checked)} /> Keep with next</label>
            <label style={chkLabel}><input type="checkbox" checked={keepTogether} onChange={e => setKeepTogether(e.target.checked)} /> Keep lines together</label>
            <label style={chkLabel}><input type="checkbox" checked={pageBreakBefore} onChange={e => setPageBreakBefore(e.target.checked)} /> Page break before</label>
          </div>
        )}
      </div>
      <DialogFooter onCancel={onClose} onApply={apply} />
    </>
  )
}

/* ─── Borders & Shading Dialog ─── */
function BordersShadingDialogContent({ editor, onClose }: { editor: Editor; onClose: () => void }) {
  const [position, setPosition] = useState<'none' | 'all' | 'top' | 'bottom' | 'left' | 'right'>('all')
  const [style, setStyle] = useState<'solid' | 'dotted' | 'dashed' | 'double'>('solid')
  const [width, setWidth] = useState('1pt')
  const [borderColor, setBorderColor] = useState('#1f3864')
  const [padding, setPadding] = useState('6px')
  const [shadingColor, setShadingColor] = useState('#ffffff')
  const [useShading, setUseShading] = useState(false)
  const [applyTo, setApplyTo] = useState<'paragraph' | 'text'>('paragraph')

  function apply() {
    const borderVal = position === 'none' ? null : `${width} ${style} ${borderColor}`
    if (applyTo === 'paragraph') {
      const updates: Record<string, string | null> = {
        border: null,
        'border-top': null,
        'border-bottom': null,
        'border-left': null,
        'border-right': null,
        padding: position === 'none' ? null : padding,
        'background-color': useShading ? shadingColor : null,
      }
      if (position === 'all') updates.border = borderVal
      else if (position === 'top') updates['border-top'] = borderVal
      else if (position === 'bottom') updates['border-bottom'] = borderVal
      else if (position === 'left') updates['border-left'] = borderVal
      else if (position === 'right') updates['border-right'] = borderVal
      updateBlockStyles(editor, updates)
    } else {
      const chain = editor.chain().focus() as any
      if (useShading) chain.setHighlight({ color: shadingColor })
      if (borderVal) chain.setTextEffectStyle?.(`border: ${borderVal}; padding: 0 3px;`)
      else chain.setTextEffectStyle?.(null)
      chain.run()
    }
    onClose()
  }

  return (
    <>
      <DialogHeader title="Borders and Shading" onClose={onClose} />
      <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label="Border Position">
            <select value={position} onChange={e => setPosition(e.target.value as any)} style={inputStyle}>
              <option value="none">No Border</option>
              <option value="all">All / Box Borders</option>
              <option value="bottom">Bottom Border</option>
              <option value="top">Top Border</option>
              <option value="left">Left Border</option>
              <option value="right">Right Border</option>
            </select>
          </Field>
          <Field label="Apply To">
            <select value={applyTo} onChange={e => setApplyTo(e.target.value as any)} style={inputStyle}>
              <option value="paragraph">Paragraph</option>
              <option value="text">Selected Text</option>
            </select>
          </Field>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
          <Field label="Style">
            <select value={style} onChange={e => setStyle(e.target.value as any)} style={inputStyle}>
              <option value="solid">Solid</option>
              <option value="dotted">Dotted</option>
              <option value="dashed">Dashed</option>
              <option value="double">Double</option>
            </select>
          </Field>
          <Field label="Width">
            <select value={width} onChange={e => setWidth(e.target.value)} style={inputStyle}>
              {['0.25pt', '0.5pt', '0.75pt', '1pt', '1.5pt', '2.25pt', '3pt', '4.5pt', '6pt'].map(w => (
                <option key={w} value={w}>{w}</option>
              ))}
            </select>
          </Field>
          <Field label="Spacing">
            <select value={padding} onChange={e => setPadding(e.target.value)} style={inputStyle}>
              {['2px', '4px', '6px', '10px', '14px'].map(p => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </Field>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field label="Border Color">
            <div style={{ display: 'flex', gap: 6 }}>
              <input type="color" value={borderColor} onChange={e => setBorderColor(e.target.value)} style={{ width: 34, height: 28, padding: 0, border: '1px solid #cbd5e1' }} />
              <input type="text" value={borderColor} onChange={e => setBorderColor(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
            </div>
          </Field>
          <Field label="Shading Fill">
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input type="checkbox" checked={useShading} onChange={e => setUseShading(e.target.checked)} />
              <input type="color" disabled={!useShading} value={shadingColor} onChange={e => setShadingColor(e.target.value)} style={{ width: 34, height: 28, padding: 0, border: '1px solid #cbd5e1' }} />
              <input type="text" disabled={!useShading} value={shadingColor} onChange={e => setShadingColor(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
            </div>
          </Field>
        </div>

        <div style={{ padding: 14, background: '#f8fafc', borderRadius: 4, border: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: 10, color: '#64748b', marginBottom: 6 }}>Preview</div>
          <div style={{
            padding,
            background: useShading ? shadingColor : '#fff',
            border: position === 'all' ? `${width} ${style} ${borderColor}` : undefined,
            borderTop: position === 'top' ? `${width} ${style} ${borderColor}` : undefined,
            borderBottom: position === 'bottom' ? `${width} ${style} ${borderColor}` : undefined,
            borderLeft: position === 'left' ? `${width} ${style} ${borderColor}` : undefined,
            borderRight: position === 'right' ? `${width} ${style} ${borderColor}` : undefined,
            fontSize: 12,
          }}>
            Sample paragraph border and shading preview.
          </div>
        </div>
      </div>
      <DialogFooter onCancel={onClose} onApply={apply} />
    </>
  )
}

/* ─── Styles Pane / Manager Dialog ─── */
function StylesDialogContent({
  editor,
  onClose,
  customStyles,
  setCustomStyles,
  onActiveStyleChange,
}: {
  editor: Editor
  onClose: () => void
  customStyles: StyleDef[]
  setCustomStyles: React.Dispatch<React.SetStateAction<StyleDef[]>>
  onActiveStyleChange: (name: string) => void
}) {
  const [newName, setNewName] = useState('')
  const [filter, setFilter] = useState('')
  const allStyles = [...BUILTIN_STYLES, ...customStyles].filter(s =>
    s.label.toLowerCase().includes(filter.toLowerCase())
  )

  function createFromSelection() {
    const label = newName.trim()
    if (!label) return
    const attrs = editor.getAttributes('textStyle') || {}
    const style: StyleDef = {
      id: `custom-${Date.now()}`,
      label,
      heading: editor.isActive('heading', { level: 1 }) ? 1 : editor.isActive('heading', { level: 2 }) ? 2 : editor.isActive('heading', { level: 3 }) ? 3 : null,
      fontFamily: attrs.fontFamily,
      fontSize: attrs.fontSize,
      color: attrs.color,
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      builtIn: false,
    }
    setCustomStyles(prev => [...prev, style])
    setNewName('')
    onActiveStyleChange(label)
  }

  return (
    <>
      <DialogHeader title="Styles Pane & Manager" onClose={onClose} />
      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            placeholder="Filter styles…"
            value={filter}
            onChange={e => setFilter(e.target.value)}
            style={{ ...inputStyle, flex: 1 }}
          />
          <button
            type="button"
            onClick={() => { editor.chain().focus().unsetAllMarks().setParagraph().run(); onActiveStyleChange('Normal') }}
            style={secBtnStyle}
          >
            Clear Formatting
          </button>
        </div>

        <div style={{ border: '1px solid #e2e8f0', borderRadius: 4, maxHeight: 260, overflowY: 'auto' }}>
          {allStyles.map(s => (
            <div
              key={s.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 10px',
                borderBottom: '1px solid #f1f5f9',
                cursor: 'pointer',
              }}
              onClick={() => {
                applyStyleToEditor(editor, s)
                onActiveStyleChange(s.label)
                onClose()
              }}
            >
              <span style={{
                fontFamily: s.fontFamily || 'Calibri',
                fontSize: 13,
                fontWeight: s.bold ? 700 : 400,
                fontStyle: s.italic ? 'italic' : 'normal',
                color: s.color || '#1f1f1f',
                textDecoration: s.underline ? 'underline' : 'none',
              }}>
                {s.label}
              </span>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span style={{ fontSize: 10, color: '#94a3b8' }}>
                  {s.heading ? `H${s.heading}` : '¶'}
                </span>
                {!s.builtIn && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation()
                      setCustomStyles(prev => prev.filter(item => item.id !== s.id))
                    }}
                    style={{ fontSize: 11, color: '#dc2626', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 6, paddingTop: 4 }}>
          <input
            placeholder="New style name from selection…"
            value={newName}
            onChange={e => setNewName(e.target.value)}
            style={{ ...inputStyle, flex: 1 }}
          />
          <button type="button" onClick={createFromSelection} style={priBtnStyle}>
            Create Style
          </button>
        </div>
      </div>
      <DialogFooter onCancel={onClose} onApply={onClose} applyLabel="Done" />
    </>
  )
}

function DialogHeader({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
      <span style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>{title}</span>
      <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: 16, cursor: 'pointer', color: '#64748b' }}>✕</button>
    </div>
  )
}

function DialogFooter({
  onCancel,
  onApply,
  applyLabel = 'OK',
  secondaryLabel,
  onSecondary,
}: {
  onCancel: () => void
  onApply: () => void
  applyLabel?: string
  secondaryLabel?: string
  onSecondary?: () => void
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', borderTop: '1px solid #e2e8f0', background: '#f8fafc' }}>
      <div>
        {secondaryLabel && onSecondary && (
          <button type="button" onClick={onSecondary} style={secBtnStyle}>{secondaryLabel}</button>
        )}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" onClick={onCancel} style={secBtnStyle}>Cancel</button>
        <button type="button" onClick={onApply} style={priBtnStyle}>{applyLabel}</button>
      </div>
    </div>
  )
}

function TabBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: '8px 4px',
        background: 'none',
        border: 'none',
        borderBottom: active ? '2px solid #6D28D9' : '2px solid transparent',
        color: active ? '#6D28D9' : '#64748b',
        fontWeight: active ? 600 : 400,
        fontSize: 12.5,
        cursor: 'pointer',
      }}
    >
      {children}
    </button>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label style={{ display: 'block', fontSize: 11, color: '#475569', fontWeight: 600, marginBottom: 4 }}>{label}</label>
      {children}
    </div>
  )
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  height: 28,
  fontSize: 12,
  border: '1px solid #cbd5e1',
  borderRadius: 4,
  padding: '0 8px',
  boxSizing: 'border-box',
  background: '#fff',
}

const chkLabel: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  cursor: 'pointer',
  color: '#334155',
}

const priBtnStyle: React.CSSProperties = {
  height: 28,
  padding: '0 14px',
  background: '#6D28D9',
  color: '#fff',
  border: 'none',
  borderRadius: 4,
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
}

const secBtnStyle: React.CSSProperties = {
  height: 28,
  padding: '0 12px',
  background: '#fff',
  color: '#334155',
  border: '1px solid #cbd5e1',
  borderRadius: 4,
  fontSize: 12,
  cursor: 'pointer',
}
