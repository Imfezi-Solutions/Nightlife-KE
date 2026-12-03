import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  const supabase = await createClient()
  const { data: claims, error: authError } = await supabase.auth.getClaims()
  const userId = String(claims?.claims?.sub || '')
  if (authError || !userId) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })
  if (!process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY) {
    return NextResponse.json({ error: 'Push notifications are not configured on this deployment yet.' }, { status: 503 })
  }

  const body = await request.json().catch(() => null)
  const sub = body?.subscription
  const endpoint = typeof sub?.endpoint === 'string' ? sub.endpoint : ''
  const p256dh = typeof sub?.keys?.p256dh === 'string' ? sub.keys.p256dh : ''
  const auth = typeof sub?.keys?.auth === 'string' ? sub.keys.auth : ''
  if (!endpoint.startsWith('https://') || !p256dh || !auth) {
    return NextResponse.json({ error: 'Invalid push subscription.' }, { status: 400 })
  }

  const { error } = await (supabase as any).from('push_subscriptions').upsert({
    user_id: userId,
    endpoint,
    p256dh,
    auth,
    user_agent: request.headers.get('user-agent'),
    updated_at: new Date().toISOString(),
  }, { onConflict: 'endpoint' })

  if (error) return NextResponse.json({ error: 'Could not save notification settings.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}

export async function DELETE(request: Request) {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = String(claims?.claims?.sub || '')
  if (!userId) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const endpoint = typeof body?.endpoint === 'string' ? body.endpoint : ''
  if (!endpoint.startsWith('https://')) {
    return NextResponse.json({ error: 'A valid subscription endpoint is required.' }, { status: 400 })
  }

  const { error } = await (supabase as any).from('push_subscriptions')
    .delete()
    .eq('user_id', userId)
    .eq('endpoint', endpoint)

  if (error) return NextResponse.json({ error: 'Could not remove notification setting.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
