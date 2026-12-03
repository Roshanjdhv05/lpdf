import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import LpdfViewer from '@/components/viewer/LpdfViewer'

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = createClient()
  const { data: doc } = await supabase
    .from('documents')
    .select('title, description')
    .eq('id', params.id)
    .maybeSingle()

  if (!doc) return { title: 'Document Not Found' }

  return {
    title: `${doc.title} — LivePDF`,
    description: doc.description || `View ${doc.title} on LivePDF`,
  }
}

export const revalidate = 0

export default async function PublicViewerPage({ params }: { params: { id: string } }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let query = supabase
    .from('documents')
    .select('*')
    .eq('id', params.id)

  if (user) {
    query = query.or(`published.eq.true,user_id.eq.${user.id}`)
  } else {
    query = query.eq('published', true)
  }

  const { data: doc, error } = await query.maybeSingle()

  if (error || !doc) {
    // Fallback: try direct select
    const { data: fallbackDoc } = await supabase
      .from('documents')
      .select('*')
      .eq('id', params.id)
      .maybeSingle()

    if (!fallbackDoc) notFound()
    return <LpdfViewer doc={fallbackDoc} />
  }

  return <LpdfViewer doc={doc} />
}
