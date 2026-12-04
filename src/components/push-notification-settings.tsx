'use client'

import { useEffect, useState } from 'react'

function applicationServerKey(value: string) {
  const padding = '='.repeat((4 - value.length % 4) % 4)
  const raw = atob((value + padding).replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(raw, (character) => character.charCodeAt(0))
}

export default function PushNotificationSettings() {
  const [busy, setBusy] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [supported, setSupported] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const check = async () => {
      const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
      setSupported(canPush)
      if (!canPush) return
      try {
        const registration = await navigator.serviceWorker.ready
        const subscription = await registration.pushManager.getSubscription()
        setEnabled(Boolean(subscription))
      } catch {
        setEnabled(false)
      }
    }
    void check()
  }, [])

  async function enable() {
    setBusy(true)
    setNotice('')
    try {
      if (!supported) throw new Error('This browser does not support web push notifications.')
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
      if (!key) throw new Error('The VAPID public key is missing from this deployment. Please try again after the site is updated.')
      const permission = await Notification.requestPermission()
      if (permission !== 'granted') throw new Error('Notifications were not allowed. You can change this in your browser settings.')

      const registration = await navigator.serviceWorker.ready
      const existing = await registration.pushManager.getSubscription()

      // Remove the previous browser and server records first. This is important
      // when the VAPID application-server key has changed.
      if (existing) {
        const removeResponse = await fetch('/api/push/subscription', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        })
        if (!removeResponse.ok) {
          const result = await removeResponse.json().catch(() => ({}))
          throw new Error(result.error || 'Could not replace the previous device subscription.')
        }
        await existing.unsubscribe()
      }

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey(key),
      })

      const response = await fetch('/api/push/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription }),
      })
      const result = await response.json()
      if (!response.ok) {
        await subscription.unsubscribe().catch(() => false)
        throw new Error(result.error || 'Could not save this device subscription.')
      }

      setEnabled(true)
      setNotice('Subscription refreshed successfully. Send a test notification to verify delivery.')
    } catch (error) {
      setEnabled(false)
      setNotice(error instanceof Error ? error.message : 'Could not refresh notifications on this device.')
    } finally {
      setBusy(false)
    }
  }

  async function disable() {
    setBusy(true)
    setNotice('')
    try {
      const registration = await navigator.serviceWorker.ready
      const subscription = await registration.pushManager.getSubscription()
      if (subscription) {
        const response = await fetch('/api/push/subscription', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        })
        if (!response.ok) throw new Error('Could not remove this device from your notification settings.')
        await subscription.unsubscribe()
      }
      setEnabled(false)
      setNotice('Push notifications are disabled on this device.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not disable notifications.')
    } finally {
      setBusy(false)
    }
  }

  async function sendTest() {
    setBusy(true)
    setNotice('')
    try {
      const response = await fetch('/api/push/test', { method: 'POST' })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'The test notification could not be sent.')
      setNotice('Test accepted by the push provider. Check your phone notifications.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not send a test notification.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="glass mt-8 rounded-2xl p-5">
      <h2 className="text-lg font-bold">Phone notifications</h2>
      <p className="mt-2 text-sm text-zinc-400">
        Get an alert when someone sends you a private message. Permission is managed by your browser and can be turned off at any time.
      </p>
      {!supported && <p className="mt-3 text-xs text-amber-200">This browser does not support web push notifications. Try installing Nightlife KE and opening it in a supported browser.</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" disabled={busy || !supported} onClick={enable} className="rounded-xl bg-lime-300 px-4 py-3 text-sm font-bold text-black disabled:opacity-50">
          {busy ? 'Working…' : enabled ? 'Refresh subscription' : 'Enable notifications'}
        </button>
        <button type="button" disabled={busy || !enabled} onClick={sendTest} className="rounded-xl border border-lime-300/30 px-4 py-3 text-sm font-semibold text-lime-200 disabled:opacity-40">
          Send test
        </button>
        <button type="button" disabled={busy || !enabled} onClick={disable} className="rounded-xl border border-white/15 px-4 py-3 text-sm disabled:opacity-40">
          Disable on this device
        </button>
      </div>
      {notice && <p role="status" aria-live="polite" className="mt-3 text-xs text-zinc-300">{notice}</p>}
    </section>
  )
}
