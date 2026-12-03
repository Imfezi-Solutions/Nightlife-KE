'use client'

import { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: 'https://nightlife.co.ke/auth/callback?next=/update-password',
    })
    setLoading(false)
    if (error) {
      setError('We could not send the reset email right now. Please try again shortly.')
      return
    }
    // Supabase intentionally gives the same response for known and unknown addresses.
    setSent(true)
  }

  return <main className="noise flex min-h-screen items-center justify-center px-5 py-12"><div className="glass w-full max-w-md rounded-[2rem] p-8 sm:p-10">
    <Link href="/login" className="text-sm font-semibold text-lime-300">← Back to sign in</Link>
    <p className="mt-12 text-xs font-bold uppercase tracking-[.25em] text-lime-300">Account recovery</p>
    <h1 className="mt-3 text-4xl font-black tracking-tight">Forgot your password?</h1>
    {sent ? <>
      <p role="status" className="mt-5 leading-7 text-zinc-300">If an account exists for <strong>{email}</strong>, we have sent a password reset link. Check your inbox and spam folder, then open the link on this device to choose a new password.</p>
      <Link href="/login" className="mt-8 block rounded-xl bg-lime-300 px-5 py-4 text-center font-bold text-black">Back to sign in</Link>
    </> : <>
      <p className="mt-4 leading-7 text-zinc-400">Enter the email address linked to your Nightlife KE account. We’ll send you a secure link to reset your password.</p>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <label className="block text-sm text-zinc-300">Email address<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white outline-none focus:border-lime-300" placeholder="you@example.com" /></label>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <button type="submit" disabled={loading} className="w-full rounded-xl bg-lime-300 px-5 py-4 font-bold text-black disabled:opacity-60">{loading ? 'Sending…' : 'Send reset link'}</button>
      </form>
    </>}
  </div></main>
}
