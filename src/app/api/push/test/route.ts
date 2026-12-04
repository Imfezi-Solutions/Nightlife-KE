import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { sendPushToUser } from '@/lib/push'

export async function POST() {
  const supabase = await createClient()
  const { data: claims, error } = await supabase.auth.getClaims()
  const userId = String(claims?.claims?.sub || '')
  if (error || !userId) return NextResponse.json({ error: 'Sign in required.' }, { status: 401 })

  const result = await sendPushToUser(supabase as any, userId, {
    title: 'Nightlife KE notifications are working',
    body: 'This is a test notification sent to this device.',
    url: '/settings/account',
    tag: 'nightlife-push-test',
  })

  if (result.reason === 'not_configured' || result.reason === 'invalid_vapid_configuration') {
    return NextResponse.json({ error: 'Push delivery is not configured correctly yet.' }, { status: 503 })
  }
  if (result.reason === 'no_subscriptions') {
    return NextResponse.json({ error: 'No saved device subscription. Refresh the subscription first.' }, { status: 409 })
  }
  if (result.reason === 'subscription_lookup_failed') {
    return NextResponse.json({ error: 'Could not read this account’s saved device subscriptions.' }, { status: 500 })
  }
  if (!result.sent) {
    const status = result.providerStatus
    const detail = status ? ` Push provider status: ${status}.` : ''
    return NextResponse.json({ error: `The push provider rejected delivery.${detail} Please refresh this device subscription and try again.` }, { status: 502 })
  }
  return NextResponse.json({ ok: true, sent: result.sent })
}
