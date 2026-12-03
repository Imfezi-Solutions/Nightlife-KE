'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { createStoryAction, deleteStoryAction } from '@/app/stories/actions'

type Story = {
  id: string; user_id: string; body: string; media_url: string | null
  media_type: 'image' | 'video' | null; visibility: string; created_at: string
  expires_at: string
  profile?: { username: string; display_name: string | null; avatar_url: string | null } | null
}

export default function StoryStrip({ stories, currentUserId }: { stories: Story[]; currentUserId: string }) {
  const router = useRouter()
  const [activeUser, setActiveUser] = useState<string | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [composerOpen, setComposerOpen] = useState(false)
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase.channel('stories-live:' + currentUserId)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'social_stories' }, () => router.refresh())
      .subscribe()
    return () => { void supabase.removeChannel(channel) }
  }, [currentUserId, router])
  const grouped = useMemo(() => {
    const map = new Map<string, Story[]>()
    for (const story of stories) map.set(story.user_id, [...(map.get(story.user_id) || []), story])
    return [...map.entries()]
  }, [stories])
  const activeStories = grouped.find(([id]) => id === activeUser)?.[1] || []
  const current = activeStories[activeIndex]
  const open = (userId: string) => { setActiveUser(userId); setActiveIndex(0) }
  const advance = () => {
    if (activeIndex + 1 < activeStories.length) setActiveIndex(activeIndex + 1)
    else { const next = grouped.findIndex(([id]) => id === activeUser) + 1; if (next < grouped.length) open(grouped[next][0]); else setActiveUser(null) }
  }
  return <section className="glass rounded-2xl p-4" aria-label="Stories">
    <div className="mb-3 flex items-center justify-between"><div><h2 className="font-bold">Stories & status</h2><p className="text-xs text-zinc-500">Disappear after 24 hours · Updates live</p></div><button type="button" onClick={() => setComposerOpen(!composerOpen)} className="rounded-full bg-lime-300 px-3 py-2 text-xs font-bold text-black">{composerOpen ? 'Close' : '+ Add story'}</button></div>
    {composerOpen && <form action={createStoryAction} className="mb-4 space-y-3 rounded-xl border border-white/10 bg-black/20 p-3">
      <textarea name="body" maxLength={500} rows={3} placeholder="Share a moment or status…" className="w-full rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-sm" />
      <label className="block text-xs text-zinc-400">Add a photo or short video <input name="media" type="file" accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime" className="mt-2 block w-full text-xs" /></label>
      <div className="flex flex-wrap items-center justify-between gap-2"><select name="visibility" className="rounded-lg border border-white/10 bg-zinc-900 px-3 py-2 text-xs"><option value="public">Everyone</option><option value="followers">Followers only</option></select><button className="rounded-lg bg-lime-300 px-4 py-2 text-xs font-bold text-black">Share story</button></div>
      <p className="text-[11px] text-zinc-500">Photos up to 8 MB · videos up to 30 MB · expires automatically in 24 hours</p>
    </form>}
    <div className="flex gap-4 overflow-x-auto pb-1">
      <button type="button" onClick={() => setComposerOpen(true)} className="flex w-16 shrink-0 flex-col items-center gap-2 text-center"><span className="grid h-14 w-14 place-items-center rounded-full border-2 border-dashed border-lime-300/70 text-2xl text-lime-200">+</span><span className="w-full truncate text-[11px] text-zinc-300">Your story</span></button>
      {grouped.map(([userId, items]) => { const profile = items[0].profile; const own = userId === currentUserId; return <button key={userId} type="button" onClick={() => open(userId)} className="flex w-16 shrink-0 flex-col items-center gap-2 text-center"><span className="rounded-full bg-gradient-to-tr from-fuchsia-500 via-rose-500 to-amber-300 p-[2px]"><span className="grid h-[52px] w-[52px] place-items-center overflow-hidden rounded-full border-2 border-zinc-950 bg-zinc-800">{profile?.avatar_url ? <img src={profile.avatar_url} alt="" className="h-full w-full object-cover" /> : <span className="font-bold">{(profile?.display_name || profile?.username || 'N')[0].toUpperCase()}</span>}</span></span><span className="w-full truncate text-[11px] text-zinc-300">{own ? 'Your story' : profile?.display_name || profile?.username || 'Member'}</span></button> })}
    </div>
    {current && <div role="dialog" aria-modal="true" aria-label="Story viewer" className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-3" onClick={() => setActiveUser(null)}>
      <div className="relative flex h-[min(88vh,760px)] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-zinc-950" onClick={e => e.stopPropagation()}>
        <div className="flex gap-1 p-3">{activeStories.map((s, i) => <span key={s.id} className="h-1 flex-1 rounded-full bg-white/20"><span className={'block h-full rounded-full ' + (i <= activeIndex ? 'bg-white' : 'bg-transparent')} /></span>)}</div>
        <header className="flex items-center justify-between px-4 pb-3"><div className="flex items-center gap-2">{current.profile?.avatar_url && <img src={current.profile.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />}<span className="text-sm font-semibold">{current.profile?.display_name || current.profile?.username || 'Member'}</span><span className="text-xs text-zinc-500">{new Date(current.created_at).toLocaleTimeString('en-KE',{hour:'2-digit',minute:'2-digit',timeZone:'Africa/Nairobi'})} EAT</span></div><button type="button" onClick={() => setActiveUser(null)} className="px-2 text-2xl">×</button></header>
        <div className="relative flex min-h-0 flex-1 items-center justify-center bg-black" onClick={advance}>{current.media_type === 'video' && current.media_url ? <video src={current.media_url} autoPlay controls playsInline className="max-h-full max-w-full" /> : current.media_url ? <img src={current.media_url} alt="Story" className="max-h-full max-w-full object-contain" /> : <p className="whitespace-pre-wrap px-8 text-center text-2xl font-bold">{current.body}</p>}{current.media_url && current.body && <p className="absolute bottom-5 left-4 right-4 rounded-xl bg-black/60 p-3 text-center text-white">{current.body}</p>}<button type="button" aria-label="Next story" onClick={e => {e.stopPropagation(); advance()}} className="absolute right-2 top-1/2 rounded-full bg-black/40 px-3 py-4">›</button></div>
        <footer className="flex items-center justify-between p-3"><span className="text-xs text-zinc-500">{activeIndex + 1} of {activeStories.length}</span>{current.user_id === currentUserId && <form action={deleteStoryAction}><input type="hidden" name="story_id" value={current.id}/><button className="text-xs text-red-300">Delete story</button></form>}</footer>
      </div>
    </div>}
  </section>
}
