export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET
  if (cronSecret) {
    const authHeader = req.headers.get('authorization')
    if (authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  try {
    const supabase = createClient()
    const { count, error } = await supabase
      .from('documents')
      .select('id', { count: 'exact', head: true })

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json({
      ok: true,
      timestamp: new Date().toISOString(),
      documentsCount: count ?? 0,
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Database ping failed' },
      { status: 500 }
    )
  }
}
