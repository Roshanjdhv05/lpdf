import { create } from 'zustand'
import type { PdfElement } from '@/lib/pdf/extractPdf'

export type PageElement = PdfElement

export interface Doc {
  id: string
  title: string
  content: string
  author: string | null
  category: string | null
  description: string | null
  published: boolean
  version: number
  views: number
  downloads: number
  created_at: string
  updated_at: string
}

interface EditorState {
  doc: Doc | null
  pdfElements: PageElement[][] | null
  isDirty: boolean
  isSaving: boolean
  lastSaved: Date | null
  setDoc: (doc: Doc) => void
  setPdfElements: (pages: PageElement[][] | null) => void
  updateContent: (content: string) => void
  updateTitle: (title: string) => void
  updateMeta: (meta: Partial<Doc>) => void
  setSaving: (v: boolean) => void
  markSaved: () => void
  reset: () => void
}

export const useEditorStore = create<EditorState>((set) => ({
  doc: null,
  pdfElements: null,
  isDirty: false,
  isSaving: false,
  lastSaved: null,

  setDoc: (doc) => set({ doc, isDirty: false }),
  setPdfElements: (pdfElements) => set({ pdfElements }),

  updateContent: (content) =>
    set((s) => ({
      doc: s.doc ? { ...s.doc, content } : null,
      isDirty: true,
    })),

  updateTitle: (title) =>
    set((s) => ({
      doc: s.doc ? { ...s.doc, title } : null,
      isDirty: true,
    })),

  updateMeta: (meta) =>
    set((s) => ({
      doc: s.doc ? { ...s.doc, ...meta } : null,
      isDirty: true,
    })),

  setSaving: (isSaving) => set({ isSaving }),

  markSaved: () =>
    set({ isDirty: false, isSaving: false, lastSaved: new Date() }),

  reset: () => set({ doc: null, pdfElements: null, isDirty: false, isSaving: false, lastSaved: null }),
}))
