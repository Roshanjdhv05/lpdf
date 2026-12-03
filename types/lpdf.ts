export interface LPDFDocument {
  version: '1.0'
  meta: {
    title: string
    createdAt: string
    updatedAt: string
    author?: string
  }
  pages: LPDFPage[]
}

export interface LPDFPage {
  id: string
  header?: string // HTML string
  footer?: string // HTML string
  content: string // TipTap HTML content for this page
}
