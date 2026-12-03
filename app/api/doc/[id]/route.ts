import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Cache-Control': 'no-store, max-age=0',
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS })
}

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let query = supabase
    .from('documents')
    .select('id, title, content, version, author, category, description, updated_at, views, published')
    .eq('id', params.id)

  if (user) {
    query = query.or(`published.eq.true,user_id.eq.${user.id}`)
  } else {
    query = query.eq('published', true)
  }

  const { data: doc, error } = await query.maybeSingle()

  if (error || !doc) {
    // Fallback: direct select if RLS already permits
    const { data: fallbackDoc } = await supabase
      .from('documents')
      .select('id, title, content, version, author, category, description, updated_at, views')
      .eq('id', params.id)
      .maybeSingle()

    if (!fallbackDoc) {
      return NextResponse.json({ error: 'Not found' }, { status: 404, headers: CORS_HEADERS })
    }

    return NextResponse.json(
      {
        docId: fallbackDoc.id,
        title: fallbackDoc.title,
        content: fallbackDoc.content,
        version: fallbackDoc.version,
        author: fallbackDoc.author,
        category: fallbackDoc.category,
        updatedAt: fallbackDoc.updated_at,
      },
      { headers: CORS_HEADERS }
    )
  }

  return NextResponse.json(
    {
      docId: doc.id,
      title: doc.title,
      content: doc.content,
      version: doc.version,
      author: doc.author,
      category: doc.category,
      updatedAt: doc.updated_at,
    },
    { headers: CORS_HEADERS }
  )
}
