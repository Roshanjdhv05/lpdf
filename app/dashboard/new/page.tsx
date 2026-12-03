import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function NewDocPage() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // Create a new blank doc and redirect to its editor
  const { data: profile } = await supabase
    .from('profiles')
    .select('display_name')
    .eq('id', user.id)
    .single()

  const { data: doc, error } = await supabase
    .from('documents')
    .insert({
      user_id: user.id,
      title: 'Untitled Document',
      content: '<p></p>',
      author: profile?.display_name || user.email?.split('@')[0] || 'Author',
      category: 'Other',
    })
    .select()
    .single()

  if (error || !doc) {
    redirect('/dashboard')
  }

  redirect(`/dashboard/${doc.id}`)
}
