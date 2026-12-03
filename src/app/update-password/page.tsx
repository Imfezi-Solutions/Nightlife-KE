'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function UpdatePasswordPage() {
  const [checking, setChecking] = useState(true)
  const [hasSession, setHasSession] = useState(false)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [updated, setUpdated] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setHasSession(Boolean(data.session))
        setChecking(false)
      }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active && session) setHasSession(true)
    })
    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password.length < 8) {
      setError('Your new password must contain at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (error) {
      setError('We could not update your password. Request a fresh reset link and try again.')
      return
    }
    setUpdated(true)
  }

  return <main className="noise flex min-h-screen items-center justify-center px-5 py-12"><div className="glass w-full max-w-md rounded-[2rem] p-8 sm:p-10">
    <Link href="/login" className="text-sm font-semibold text-lime-300">← Back to sign in</Link>
    <p className="mt-12 text-xs font-bold uppercase tracking-[.25em] text-lime-300">Account recovery</p>
    <h1 className="mt-3 text-4xl font-black tracking-tight">Set a new password.</h1>
    {checking ? <p className="mt-5 text-zinc-400">Verifying your reset link…</p> : updated ? <>
      <p role="status" className="mt-5 leading-7 text-lime-200">Your password has been updated successfully. You can now continue using Nightlife KE with your new password.</p>
      <Link href="/community" className="mt-8 block rounded-xl bg-lime-300 px-5 py-4 text-center font-bold text-black">Continue to Nightlife KE</Link>
    </> : !hasSession ? <>
      <p className="mt-5 leading-7 text-zinc-300">This reset link is invalid or has expired. Request a new link to continue.</p>
      <Link href="/forgot-password" className="mt-8 block rounded-xl bg-lime-300 px-5 py-4 text-center font-bold text-black">Request a new reset link</Link>
    </> : <>
      <p className="mt-4 leading-7 text-zinc-400">Choose a strong password with at least 8 characters.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block text-sm text-zinc-300">New password<input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={event => setPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-lime-300" /></label>
        <label className="block text-sm text-zinc-300">Confirm new password<input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-lime-300" /></label>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-xl bg-lime-300 px-5 py-4 font-bold text-black disabled:opacity-60">{loading ? 'Updating…' : 'Update password'}</button>
      </form>
    </>}
  </div></main>
}
