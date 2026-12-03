"use client"

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Member = { username: string | null; role: string | null }

const primary = [
  { href: '/community', label: 'Home', icon: '⌂' },
  { href: '/people', label: 'People', icon: '◎' },
  { href: '/nearby', label: 'Nearby', icon: '⌖' },
]
const groups = [
  { title: 'Connect', links: [
    { href: '/messages', label: 'Messages' },
    { href: '/notifications', label: 'Notifications' },
    { href: '/events', label: 'Events' },
  ]},
  { title: 'Explore', links: [
    { href: '/discover', label: 'Explore clubs' },
    { href: '/clubs/new', label: 'Create a club' },
  ]},
  { title: 'Your account', links: [
    { href: '/wallet', label: 'Wallet' },
    { href: '/settings/account', label: 'Account settings' },
    { href: '/advertise', label: 'Advertise with us' },
  ]},
]

export default function AppNavigation() {
  const pathname = usePathname()
  const router = useRouter()
  const [member, setMember] = useState<Member | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let active = true
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return
      const [{ data: profile }, { data: admin }] = await Promise.all([
        supabase.from('profiles').select('username').eq('id', data.user.id).maybeSingle(),
        supabase.from('platform_admins').select('role').eq('user_id', data.user.id).maybeSingle(),
      ])
      if (active) setMember({ username: profile?.username ?? null, role: admin?.role ?? null })
    })
    return () => { active = false }
  }, [pathname])

  useEffect(() => { setOpen(false) }, [pathname])

  if (!member || ['/login', '/age-gate', '/verify-age', '/onboarding'].some(p => pathname.startsWith(p))) return null

  // Build a fresh menu tree on every render. Never mutate the shared module-level
  // groups array: doing so duplicated the profile link on each render and pushed
  // the other menu entries out of view.
  const links = groups.map((group, index) => ({
    ...group,
    links: index === 2 && member.username
      ? [group.links[0], { href: '/profile/' + member.username, label: 'My profile' }, ...group.links.slice(1)]
      : [...group.links],
  }))

  async function signOut() {
    setBusy(true)
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return <>
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090a10]/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/community" className="shrink-0 text-base font-black tracking-tight sm:text-lg">NIGHTLIFE<span className="text-lime-300"> KE</span></Link>
        <nav aria-label="Main navigation" className="ml-auto flex min-w-0 items-center gap-1 sm:gap-2">
          {primary.map(item => <Link key={item.href} href={item.href} aria-current={pathname === item.href ? 'page' : undefined} className={`rounded-xl px-3 py-2 text-xs font-semibold transition sm:px-4 sm:text-sm ${pathname === item.href ? 'bg-lime-300 text-black' : 'text-zinc-300 hover:bg-white/10 hover:text-white'}`}>{item.label}</Link>)}
        </nav>
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="ml-1 flex shrink-0 items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"><span aria-hidden>☰</span><span className="hidden sm:inline">Menu</span></button>
      </div>
    </header>
    {open && <div className="fixed inset-0 z-50">
      <button aria-label="Close menu" onClick={() => setOpen(false)} className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <aside role="dialog" aria-modal="true" aria-label="Site menu" className="absolute right-0 top-0 flex h-full w-[min(88vw,360px)] flex-col overflow-y-auto border-l border-white/10 bg-[#101019] p-5 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-5"><div><p className="text-lg font-black">NIGHTLIFE<span className="text-lime-300"> KE</span></p><p className="mt-1 text-xs text-zinc-500">Your world, all in one place</p></div><button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg border border-white/10 px-3 py-2 text-zinc-300">✕</button></div>
        <div className="mt-5 space-y-6">
          {links.map(group => <section key={group.title}><h2 className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-zinc-500">{group.title}</h2><nav className="space-y-1">{group.links.map(item => <Link key={item.href} href={item.href} className={`block rounded-xl px-4 py-3 text-sm font-medium ${pathname === item.href ? 'bg-lime-300/10 text-lime-200' : 'text-zinc-200 hover:bg-white/[.06]'}`}>{item.label}</Link>)}</nav></section>)}
          {member.role === 'super_admin' && <section><h2 className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-violet-300">Management</h2><Link href="/admin" className="block rounded-xl border border-violet-300/20 bg-violet-300/10 px-4 py-3 text-sm font-bold text-violet-200">Admin dashboard</Link></section>}
        </div>
        <button disabled={busy} onClick={signOut} className="mt-auto rounded-xl border border-white/10 px-4 py-3 text-left text-sm font-semibold text-zinc-300 hover:bg-white/5 disabled:opacity-50">{busy ? 'Signing out…' : 'Sign out'}</button>
      </aside>
    </div>}
  </>
}
