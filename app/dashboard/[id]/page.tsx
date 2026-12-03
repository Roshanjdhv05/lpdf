import { createClient } from '@/lib/supabase/server'
import { notFound, redirect } from 'next/navigation'
import EditorShell from '@/components/editor/EditorShell'

export const revalidate = 0

export default async function EditorPage({ params }: { params: { id: string } }) {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: doc } = await supabase
    .from('documents')
    .select('*')
    .eq('id', params.id)
    .eq('user_id', user.id)
    .single()

  if (!doc) notFound()

  return <EditorShell doc={doc} />
}
