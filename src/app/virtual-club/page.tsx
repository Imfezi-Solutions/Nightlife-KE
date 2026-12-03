import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function VirtualClubPage() {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (!userId) redirect('/login')
  const [{ data: clubs }, { data: memberships }] = await Promise.all([
    supabase.from('clubs').select('id,name,description,capacity,county_id').eq('status','active').eq('visibility','public').order('created_at',{ascending:false}).limit(100),
    supabase.from('club_members').select('club_id').eq('user_id',userId),
  ])
  const ids = (clubs || []).map((club:any)=>club.id)
  const [{ data: counties }, { data: rooms }] = await Promise.all([
    supabase.from('counties').select('id,name'),
    ids.length ? supabase.from('rooms').select('id,club_id,name,room_type').in('club_id',ids).eq('is_active',true).order('created_at') : Promise.resolve({data:[]}),
  ])
  const joined = new Set((memberships || []).map((m:any)=>m.club_id))
  const countyNames = new Map((counties || []).map((c:any)=>[c.id,c.name]))
  const roomByClub = new Map<string,any>()
  for (const room of rooms || []) if (!roomByClub.has(room.club_id) || room.room_type === 'dancefloor') roomByClub.set(room.club_id,room)
  const featuredClub = (clubs || []).find((club:any)=>joined.has(club.id) && roomByClub.has(club.id))
  const featuredRoom = featuredClub ? roomByClub.get(featuredClub.id) : null
  return <main className="mx-auto min-h-screen max-w-7xl px-5 py-10">
    <section className="overflow-hidden rounded-3xl border border-fuchsia-300/20 bg-gradient-to-br from-[#21102e] via-[#11121e] to-[#081923] p-8 sm:p-12">
      <p className="text-xs font-black uppercase tracking-[.28em] text-fuchsia-200">Nightlife KE · immersive experience</p>
      <h1 className="mt-3 text-4xl font-black sm:text-6xl">The Virtual Club</h1>
      <p className="mt-4 max-w-2xl text-zinc-300">Step into a shared 3D venue, meet people through live avatars, dance, explore the bar and lounge, talk by text or voice, and join the DJ floor.</p>
      <div className="mt-7 flex flex-wrap gap-3">{featuredClub && featuredRoom ? <Link href={'/clubs/'+featuredClub.id+'/rooms/'+featuredRoom.id} className="rounded-xl bg-lime-300 px-5 py-3 font-black text-black">Enter the Virtual Club →</Link> : <Link href="/discover" className="rounded-xl bg-lime-300 px-5 py-3 font-bold text-black">Find a club to join</Link>}<Link href="/discover" className="rounded-xl border border-white/20 px-5 py-3 font-bold text-white">Explore venues</Link><Link href="/clubs/new" className="rounded-xl border border-white/20 px-5 py-3 font-bold text-white">Create a club</Link></div>
    </section>
    <div className="mt-10 flex items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-widest text-lime-300">Choose your venue</p><h2 className="mt-2 text-2xl font-black">Live 3D clubs across Kenya</h2></div><span className="text-xs text-zinc-500">{clubs?.length || 0} venues</span></div>
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {(clubs || []).map((club:any)=>{const room=roomByClub.get(club.id);const isMember=joined.has(club.id);return <article key={club.id} className="glass flex flex-col rounded-2xl p-6"><p className="text-xs font-bold uppercase tracking-wider text-fuchsia-200">{countyNames.get(club.county_id)||'Kenya'} · Virtual venue</p><h3 className="mt-3 text-xl font-black">{club.name}</h3><p className="mt-2 flex-1 text-sm text-zinc-400">{club.description||'A shared space to meet and enjoy the Nightlife KE experience.'}</p><p className="mt-4 text-xs text-zinc-500">Capacity: {club.capacity} members</p><div className="mt-5">{isMember&&room?<Link href={'/clubs/'+club.id+'/rooms/'+room.id} className="block rounded-xl bg-lime-300 px-4 py-3 text-center text-sm font-black text-black">Enter 3D club →</Link>:<Link href={'/clubs/'+club.id} className="block rounded-xl border border-white/15 px-4 py-3 text-center text-sm font-bold text-zinc-100">{isMember?'View venue':'Join to enter'} →</Link>}</div></article>})}
    </div>
    {!clubs?.length&&<p className="mt-5 rounded-2xl border border-white/10 p-7 text-zinc-400">No public venues are available yet. Create a club and open its virtual venue.</p>}
  </main>
}
