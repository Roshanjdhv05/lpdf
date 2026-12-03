import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'
import { slugify } from '@/lib/utils'
import type { LPDFDocument } from '@/types/lpdf'

async function handleGenerate(
  request: Request,
  params: { id: string }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  // First try to find document owned by authenticated user, or if published, allow public/recipient download
  let query = supabase
    .from('documents')
    .select('*')
    .eq('id', params.id)

  if (user) {
    // If logged in, check user's doc or published doc
    query = query.or(`user_id.eq.${user.id},published.eq.true`)
  } else {
    // If not logged in (e.g. clicking download from shared .lpdf file or /d/[id]), allow if published
    query = query.eq('published', true)
  }

  const { data: doc, error } = await query.maybeSingle()

  if (error || !doc) {
    // Also try without filtering just in case RLS already handles public documents
    const { data: fallbackDoc } = await supabase
      .from('documents')
      .select('*')
      .eq('id', params.id)
      .maybeSingle()

    if (!fallbackDoc) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
  }

  const targetDoc = doc || (await supabase.from('documents').select('*').eq('id', params.id).single()).data
  if (!targetDoc) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  // Parse optional header/footer from body (POST) or default empty
  let headerText = ''
  let footerText = ''
  if (request.method === 'POST') {
    try {
      const body = await request.json()
      headerText = body.headerText || ''
      footerText = body.footerText || ''
    } catch {}
  }

  // Increment download count (fail-safe) and ensure converted PDFs are published for live sync
  try {
    const updatePayload: Record<string, any> = {
      downloads: (targetDoc.downloads || 0) + 1,
    }
    if (user && targetDoc.user_id === user.id && targetDoc.category === 'Converted PDF' && !targetDoc.published) {
      updatePayload.published = true
    }

    await supabase
      .from('documents')
      .update(updatePayload)
      .eq('id', params.id)

    // Log event
    await supabase.from('doc_events').insert({
      doc_id: params.id,
      event: 'download',
      version: targetDoc.version,
    })
  } catch {}

  const lpdfDocument: LPDFDocument = {
    version: '1.0',
    meta: {
      title: targetDoc.title || 'Untitled Document',
      createdAt: targetDoc.created_at || new Date().toISOString(),
      updatedAt: targetDoc.updated_at || new Date().toISOString(),
      ...(targetDoc.author ? { author: targetDoc.author } : {}),
    },
    pages: [
      {
        id: 'page-1',
        ...(headerText ? { header: headerText } : {}),
        ...(footerText ? { footer: footerText } : {}),
        content: targetDoc.content || '',
      },
    ],
  }

  const filename = `${slugify(targetDoc.title || 'document')}.lpdf`

  return new NextResponse(JSON.stringify(lpdfDocument, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
    },
  })
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  return handleGenerate(request, params)
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  return handleGenerate(request, params)
}
