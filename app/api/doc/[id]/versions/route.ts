import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  // Verify ownership
  const { data: doc } = await supabase
    .from('documents')
    .select('id')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (!doc) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  const { data: versions } = await supabase
    .from('document_versions')
    .select('id, version, saved_at')
    .eq('doc_id', params.id)
    .order('version', { ascending: false })
    .limit(20)

  return NextResponse.json({ versions: versions ?? [] })
}
