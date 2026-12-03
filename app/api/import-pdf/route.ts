export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { exec } from 'child_process'
import { promisify } from 'util'
import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import mammoth from 'mammoth'

const execAsync = promisify(exec)

/**
 * Step 1: Server-side PDF -> DOCX conversion using LibreOffice headless,
 * falling back to the Python `pdf2docx` package if LibreOffice is unavailable.
 */
async function pdfToDocx(pdfBuffer: Buffer): Promise<Buffer> {
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'lpdf-'))
  const pdfPath = path.join(tmpDir, 'input.pdf')
  const docxPath = path.join(tmpDir, 'input.docx')

  try {
    await fs.writeFile(pdfPath, pdfBuffer)

    let converted = false

    // Try LibreOffice headless first
    for (const bin of ['libreoffice', 'soffice']) {
      try {
        await execAsync(
          `${bin} --headless --convert-to docx --outdir "${tmpDir}" "${pdfPath}"`,
          { timeout: 60000 }
        )
        await fs.access(docxPath)
        converted = true
        break
      } catch {
        // Try next binary or fallback
      }
    }

    // Fallback: Python pdf2docx package
    if (!converted) {
      const pyScriptPath = path.join(tmpDir, 'convert.py')
      const pyScript = [
        'from pdf2docx import Converter',
        `cv = Converter(${JSON.stringify(pdfPath)})`,
        `cv.convert(${JSON.stringify(docxPath)})`,
        'cv.close()',
      ].join('\n')
      await fs.writeFile(pyScriptPath, pyScript, 'utf8')

      let lastErr: unknown = null
      for (const pyBin of ['python3', 'python']) {
        try {
          await execAsync(`${pyBin} "${pyScriptPath}"`, { timeout: 60000 })
          await fs.access(docxPath)
          converted = true
          break
        } catch (err) {
          lastErr = err
        }
      }

      if (!converted) {
        throw new Error(
          `PDF to DOCX conversion failed: neither LibreOffice nor Python pdf2docx is available.${
            lastErr instanceof Error ? ` (${lastErr.message})` : ''
          }`
        )
      }
    }

    const docxBuffer = await fs.readFile(docxPath)
    return docxBuffer
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => {})
  }
}

/**
 * Step 2: DOCX -> styled semantic HTML using mammoth.js
 */
async function docxToStyledHtml(docxBuffer: Buffer): Promise<string> {
  const result = await mammoth.convertToHtml(
    { buffer: docxBuffer },
    {
      styleMap: [
        "p[style-name='Heading 1'] => h1:fresh",
        "p[style-name='Heading 2'] => h2:fresh",
        "p[style-name='Heading 3'] => h3:fresh",
        'b => strong',
        'i => em',
        'u => u',
      ],
      includeDefaultStyleMap: true,
      convertImage: mammoth.images.imgElement(async (image) => {
        const buffer = await image.read('base64')
        return { src: `data:${image.contentType};base64,${buffer}` }
      }),
    }
  )
  return result.value
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'No PDF file provided' }, { status: 400 })
    }

    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      return NextResponse.json({ error: 'Uploaded file is not a PDF' }, { status: 400 })
    }

    const arrayBuffer = await file.arrayBuffer()
    const pdfBuffer = Buffer.from(arrayBuffer)

    // Step 1: PDF -> DOCX
    const docxBuffer = await pdfToDocx(pdfBuffer)

    // Step 2: DOCX -> styled semantic HTML
    const html = await docxToStyledHtml(docxBuffer)

    const title = file.name.replace(/\.pdf$/i, '').trim() || 'Untitled Document'

    // Step 3: Return semantic HTML directly for TipTap
    return NextResponse.json(
      {
        html,
        mode: 'tiptap',
        title,
      },
      {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        },
      }
    )
  } catch (error: any) {
    console.error('PDF Import error:', error)
    return NextResponse.json(
      { error: error?.message || 'Failed to convert PDF via DOCX pipeline' },
      { status: 500 }
    )
  }
}
