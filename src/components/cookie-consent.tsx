'use client'

import { useEffect, useState } from 'react'

type Preferences = { essential: true; analytics: boolean; advertising: boolean }
const KEY = 'nightlife_cookie_preferences_v1'
const DEFAULTS: Preferences = { essential: true, analytics: false, advertising: false }

export default function CookieConsent() {
  const [preferences, setPreferences] = useState<Preferences>(DEFAULTS)
  const [visible, setVisible] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY)
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Preferences>
        setPreferences({ essential: true, analytics: parsed.analytics === true, advertising: parsed.advertising === true })
      } else {
        setVisible(true)
      }
    } catch {
      setVisible(true)
    }
  }, [])

  function save(next: Preferences) {
    setPreferences(next)
    try {
      window.localStorage.setItem(KEY, JSON.stringify({ ...next, savedAt: new Date().toISOString() }))
    } catch {
      // The service remains usable when browser storage is unavailable.
    }
    setVisible(false)
    setSettingsOpen(false)
  }

  if (!visible && !settingsOpen) {
    return <button type="button" onClick={() => setSettingsOpen(true)} className="fixed bottom-4 left-4 z-[90] rounded-full border border-white/15 bg-[#11131b]/95 px-3 py-2 text-xs text-zinc-300 shadow-xl backdrop-blur">Cookie settings</button>
  }

  return (
    <div className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 p-3 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="cookie-title">
      <section className="w-full max-w-xl rounded-3xl border border-white/10 bg-[#11131b] p-6 text-white shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-lime-300">Your privacy choices</p>
        <h2 id="cookie-title" className="mt-2 text-2xl font-black">Cookie preferences</h2>
        <p className="mt-3 text-sm leading-6 text-zinc-400">Essential storage keeps Nightlife KE secure and signed in. Optional analytics and advertising storage can be enabled or declined. You can change your choice later using Cookie settings.</p>
        <div className="mt-5 space-y-3">
          <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
            <div><p className="font-semibold">Essential</p><p className="mt-1 text-xs text-zinc-500">Authentication, security and core preferences</p></div>
            <span className="text-xs font-bold text-lime-200">Always on</span>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
            <span><span className="block font-semibold">Analytics</span><span className="mt-1 block text-xs text-zinc-500">Help us understand product performance</span></span>
            <input type="checkbox" checked={preferences.analytics} onChange={e=>setPreferences(p=>({...p,analytics:e.target.checked}))} className="h-5 w-5 accent-lime-300"/>
          </label>
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
            <span><span className="block font-semibold">Advertising</span><span className="mt-1 block text-xs text-zinc-500">Measure sponsored campaigns and ad relevance</span></span>
            <input type="checkbox" checked={preferences.advertising} onChange={e=>setPreferences(p=>({...p,advertising:e.target.checked}))} className="h-5 w-5 accent-lime-300"/>
          </label>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={()=>save(DEFAULTS)} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold">Essential only</button>
          <button type="button" onClick={()=>save({essential:true,analytics:true,advertising:true})} className="rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold">Accept all</button>
          <button type="button" onClick={()=>save(preferences)} className="rounded-xl bg-lime-300 px-5 py-3 text-sm font-bold text-black">Save choices</button>
        </div>
        <p className="mt-4 text-xs text-zinc-500">Your choice is stored on this device. Optional tracking should only run when its matching preference is enabled.</p>
      </section>
    </div>
  )
}
