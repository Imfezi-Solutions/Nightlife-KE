import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'

type PushSubscriptionRow = { endpoint: string; p256dh: string; auth: string }
type PushPayload = { title: string; body: string; url?: string; tag?: string }

const webPush = require('web-push') as {
  setVapidDetails: (subject: string, publicKey: string, privateKey: string) => void
  sendNotification: (
    subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
    payload: string,
    options?: { TTL?: number; urgency?: 'very-low' | 'low' | 'normal' | 'high' }
  ) => Promise<unknown>
}

export async function sendPushToUser(_db: any, userId: string, payload: PushPayload) {
  // Push delivery runs server-side and must read the recipient's subscriptions
  // across user boundaries; RLS intentionally limits ordinary clients to own rows.
  const adminDb = createAdminClient()
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
  const privateKey = process.env.VAPID_PRIVATE_KEY
  const subject = process.env.VAPID_SUBJECT || 'mailto:imfezisolutions@outlook.com'
  if (!publicKey || !privateKey) return { sent: 0, reason: 'not_configured' as const }

  const { data, error } = await (adminDb as any)
    .from('push_subscriptions')
    .select('endpoint,p256dh,auth')
    .eq('user_id', userId)

  if (error) return { sent: 0, reason: 'subscription_lookup_failed' as const }
  const subscriptions = (data || []) as PushSubscriptionRow[]
  if (!subscriptions.length) return { sent: 0, reason: 'no_subscriptions' as const }

  try {
    webPush.setVapidDetails(subject, publicKey, privateKey)
  } catch {
    return { sent: 0, reason: 'invalid_vapid_configuration' as const }
  }

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || '/notifications',
    tag: payload.tag || 'nightlife-notification',
  })

  let sent = 0
  let providerStatus: number | undefined
  await Promise.all(subscriptions.map(async (subscription) => {
    try {
      await webPush.sendNotification({
        endpoint: subscription.endpoint,
        keys: { p256dh: subscription.p256dh, auth: subscription.auth },
      }, message, { TTL: 60 * 60, urgency: 'high' })
      sent += 1
    } catch (error) {
      const statusCode = Number((error as { statusCode?: number })?.statusCode || 0)
      if (statusCode) providerStatus = statusCode
      if (statusCode === 404 || statusCode === 410) {
        await (adminDb as any).from('push_subscriptions').delete()
          .eq('user_id', userId)
          .eq('endpoint', subscription.endpoint)
      }
    }
  }))

  return sent
    ? { sent, reason: 'sent' as const }
    : { sent: 0, reason: 'delivery_failed' as const, providerStatus }
}
