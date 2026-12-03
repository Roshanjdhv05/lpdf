import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const body = await request.json().catch(() => ({}))

  // Increment view count
  const { error: rpcError } = await supabase.rpc('increment_views', { doc_id: params.id })
  if (rpcError) {
    // Fallback: manual increment
    const { data } = await supabase
      .from('documents')
      .select('views')
      .eq('id', params.id)
      .single()

    if (data) {
      await supabase
        .from('documents')
        .update({ views: (data.views || 0) + 1 })
        .eq('id', params.id)
    }
  }

  // Log event
  await supabase.from('doc_events').insert({
    doc_id: params.id,
    event: 'view',
    version: body.version,
  })

  return NextResponse.json({ ok: true }, {
    headers: { 'Access-Control-Allow-Origin': '*' }
  })
}

export async function OPTIONS() {
  return new NextResponse(null, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  })
}
