'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import toast from 'react-hot-toast'
import Link from 'next/link'

export default function DocSettings({ doc }: { doc: any }) {
  const router = useRouter()
  const supabase = createClient()
  const [deleting, setDeleting] = useState(false)

  async function handleDelete() {
    if (!confirm(`Delete "${doc.title}"? This cannot be undone.`)) return
    setDeleting(true)
    const { error } = await supabase.from('documents').delete().eq('id', doc.id)
    if (error) {
      toast.error('Failed to delete')
      setDeleting(false)
    } else {
      toast.success('Document deleted')
      router.push('/dashboard')
    }
  }

  return (
    <div className="p-6 md:p-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-8">
        <Link href={`/dashboard/${doc.id}`} className="text-slate-400 hover:text-white">
          ← Back to editor
        </Link>
      </div>
      <h1 className="text-xl font-bold text-white mb-6">Document Settings</h1>

      <div className="bg-red-950/40 border border-red-800/40 rounded-xl p-5">
        <h2 className="text-sm font-semibold text-red-400 mb-1">Danger Zone</h2>
        <p className="text-xs text-slate-400 mb-4">This will permanently delete the document and all its history.</p>
        <button
          onClick={handleDelete}
          disabled={deleting}
          className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
        >
          {deleting ? 'Deleting…' : 'Delete Document'}
        </button>
      </div>
    </div>
  )
}
