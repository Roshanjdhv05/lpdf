import { Extension, Mark, mergeAttributes } from '@tiptap/core'

/* ─── FontFamily ─── */
export const FontFamily = Extension.create({
  name: 'fontFamily',
  addOptions() { return { types: ['textStyle'] } },
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        fontFamily: {
          default: null,
          parseHTML: el => el.style.fontFamily?.replace(/['"]/g, '') || null,
          renderHTML: attrs => attrs.fontFamily ? { style: `font-family: ${attrs.fontFamily}` } : {},
        },
      },
    }]
  },
  addCommands() {
    return {
      setFontFamily: (fontFamily: string) => ({ chain }: any) =>
        chain().setMark('textStyle', { fontFamily }).run(),
      unsetFontFamily: () => ({ chain }: any) =>
        chain().setMark('textStyle', { fontFamily: null }).removeEmptyTextStyle().run(),
    } as any
  },
})

/* ─── FontSize ─── */
export const FontSize = Extension.create({
  name: 'fontSize',
  addOptions() { return { types: ['textStyle'] } },
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        fontSize: {
          default: null,
          parseHTML: el => el.style.fontSize?.replace('pt', '') || null,
          renderHTML: attrs => attrs.fontSize ? { style: `font-size: ${attrs.fontSize}pt` } : {},
        },
      },
    }]
  },
  addCommands() {
    return {
      setFontSize: (fontSize: string) => ({ chain }: any) =>
        chain().setMark('textStyle', { fontSize }).run(),
      unsetFontSize: () => ({ chain }: any) =>
        chain().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run(),
    } as any
  },
})

/* ─── RichTextEffects (underline style, text effects, spacing, typography) ─── */
export const RichTextEffects = Extension.create({
  name: 'richTextEffects',
  addOptions() { return { types: ['textStyle'] } },
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        textEffectStyle: {
          default: null,
          parseHTML: el => el.getAttribute('data-text-effect') || null,
          renderHTML: attrs => attrs.textEffectStyle ? {
            'data-text-effect': attrs.textEffectStyle,
            style: attrs.textEffectStyle,
          } : {},
        },
        underlineVariant: {
          default: null,
          parseHTML: el => el.style.textDecorationStyle || null,
          renderHTML: attrs => attrs.underlineVariant ? {
            style: `text-decoration: underline; text-decoration-style: ${attrs.underlineVariant}`,
          } : {},
        },
      },
    }]
  },
  addCommands() {
    return {
      setTextEffectStyle: (styleStr: string | null) => ({ chain }: any) =>
        chain().setMark('textStyle', { textEffectStyle: styleStr }).removeEmptyTextStyle().run(),
      setUnderlineVariant: (variant: string | null) => ({ chain }: any) =>
        chain().setMark('textStyle', { underlineVariant: variant }).removeEmptyTextStyle().run(),
    } as any
  },
})

/* ─── Highlight Mark ─── */
export const Highlight = Mark.create({
  name: 'highlight',
  addOptions() {
    return { HTMLAttributes: {} }
  },
  addAttributes() {
    return {
      color: {
        default: null,
        parseHTML: element => element.getAttribute('data-color') || element.style.backgroundColor || null,
        renderHTML: attributes => {
          if (!attributes.color) return {}
          return {
            'data-color': attributes.color,
            style: `background-color: ${attributes.color}; border-radius: 2px; padding: 0 1px;`,
          }
        },
      },
    }
  },
  parseHTML() {
    return [{ tag: 'mark' }]
  },
  renderHTML({ HTMLAttributes }) {
    return ['mark', mergeAttributes(this.options.HTMLAttributes, HTMLAttributes), 0]
  },
  addCommands() {
    return {
      setHighlight: (attributes?: { color: string }) => ({ commands }: any) =>
        commands.setMark(this.name, attributes),
      toggleHighlight: (attributes?: { color: string }) => ({ commands }: any) =>
        commands.toggleMark(this.name, attributes),
      unsetHighlight: () => ({ commands }: any) =>
        commands.unsetMark(this.name),
    } as any
  },
})

/* ─── Subscript & Superscript Marks ─── */
export const Subscript = Mark.create({
  name: 'subscript',
  excludes: 'superscript',
  parseHTML() {
    return [
      { tag: 'sub' },
      { style: 'vertical-align=sub' },
    ]
  },
  renderHTML() {
    return ['sub', 0]
  },
  addCommands() {
    return {
      toggleSubscript: () => ({ commands }: any) => commands.toggleMark(this.name),
    } as any
  },
})

export const Superscript = Mark.create({
  name: 'superscript',
  excludes: 'subscript',
  parseHTML() {
    return [
      { tag: 'sup' },
      { style: 'vertical-align=super' },
    ]
  },
  renderHTML() {
    return ['sup', 0]
  },
  addCommands() {
    return {
      toggleSuperscript: () => ({ commands }: any) => commands.toggleMark(this.name),
    } as any
  },
})

/* ─── BlockStyle: preserves `style` & `data-style-name` on paragraph, heading, lists ─── */
export const BlockStyle = Extension.create({
  name: 'blockStyle',
  addOptions() {
    return {
      types: ['paragraph', 'heading', 'bulletList', 'orderedList', 'listItem'],
    }
  },
  addGlobalAttributes() {
    return [{
      types: this.options.types,
      attributes: {
        style: {
          default: null,
          parseHTML: el => el.getAttribute('style') || null,
          renderHTML: attrs => attrs.style ? { style: attrs.style } : {},
        },
        dataStyleName: {
          default: null,
          parseHTML: el => el.getAttribute('data-style-name') || null,
          renderHTML: attrs => attrs.dataStyleName ? { 'data-style-name': attrs.dataStyleName } : {},
        },
        listStyleType: {
          default: null,
          parseHTML: el => el.style.listStyleType || el.getAttribute('data-list-style') || null,
          renderHTML: attrs => attrs.listStyleType ? {
            'data-list-style': attrs.listStyleType,
            style: `list-style-type: ${attrs.listStyleType};`,
          } : {},
        },
        start: {
          default: 1,
          parseHTML: el => {
            const s = el.getAttribute('start')
            return s ? parseInt(s, 10) : 1
          },
          renderHTML: attrs => attrs.start && attrs.start !== 1 ? { start: String(attrs.start) } : {},
        },
      },
    }]
  },
})
