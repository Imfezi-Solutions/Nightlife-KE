import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import NearbyScanner from '@/components/nearby-scanner'

export default async function NearbyPage(){
 const supabase=await createClient()
 const {data:claims}=await supabase.auth.getClaims()
 if(!claims?.claims?.sub) redirect('/login')
 return <main className="mx-auto min-h-screen max-w-7xl px-5 py-8 sm:px-8">
  <header className="flex flex-wrap items-center justify-between gap-4"><Link href="/community" className="text-lg font-black">NIGHTLIFE<span className="text-lime-300"> KE</span></Link><nav className="flex flex-wrap gap-4 text-sm text-zinc-300"><Link href="/community">Home</Link><Link href="/people">People</Link><Link href="/discover">Clubs</Link><Link href="/messages">Messages</Link></nav></header>
  <section className="mx-auto mt-12 max-w-5xl"><p className="text-xs font-bold uppercase tracking-[.25em] text-lime-300">Around you</p><h1 className="mt-3 text-4xl font-black sm:text-5xl">Your night. Your radius.</h1><p className="mt-3 max-w-2xl text-zinc-400">Find a nearby scene, meet people who are open to connecting and start a conversation without exchanging numbers.</p><NearbyScanner/><p className="mt-10 text-center text-xs text-zinc-600">Location is optional. You can use Nightlife KE without turning Nearby on.</p></section>
 </main>
}
