"use client"

import { useState } from 'react'

export default function AffiliateCopyLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2200)
    } catch {
      setCopied(false)
    }
  }
  return <div className="mt-5 flex flex-col gap-3 sm:flex-row">
    <input readOnly value={url} onFocus={event => event.currentTarget.select()} className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-zinc-200" aria-label="Your affiliate referral link"/>
    <button type="button" onClick={copyLink} className="rounded-xl bg-fuchsia-300 px-6 py-3 font-bold text-black">{copied ? 'Copied!' : 'Copy referral link'}</button>
  </div>
}
