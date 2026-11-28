import Link from 'next/link'
import {createClient} from '@/lib/supabase/server'

export default async function AdvertisePage(){
  const supabase=await createClient()
  const db=supabase as any
  const {data:officialId}=await db.rpc('get_official_profile_id')
  const {data:official}=officialId
    ? await db.from('profiles').select('username,display_name').eq('id',officialId).maybeSingle()
    : {data:null}
  const messageHref=official?.username
    ? `/profile/${encodeURIComponent(official.username)}`
    : '/login'

  return <main className="mx-auto min-h-screen max-w-2xl px-5 py-12">
    <Link href="/" className="text-sm text-lime-300">← Nightlife KE</Link>
    <p className="mt-10 text-xs font-bold uppercase tracking-widest text-lime-300">Partner with Imfezi Solutions</p>
    <h1 className="mt-3 text-4xl font-black">Advertise on Nightlife KE</h1>
    <p className="mt-4 leading-7 text-zinc-400">Reach adults using sponsored placements on Nightlife KE. To discuss a campaign, message the official Imfezi account directly on Nightlife KE.</p>
    <section className="glass mt-8 rounded-3xl p-6 sm:p-8">
      <p className="text-sm font-semibold text-lime-200">Advertising enquiries</p>
      <h2 className="mt-2 text-2xl font-black">Talk to Imfezi directly</h2>
      <p className="mt-3 leading-7 text-zinc-400">Send us a DM with your brand, the kind of promotion you have in mind and your preferred campaign dates. We’ll discuss available placements, pricing and payment with you privately.</p>
      <Link href={messageHref} className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-lime-300 px-5 py-4 font-bold text-black hover:bg-lime-200">DM Imfezi to advertise</Link>
      <p className="mt-4 text-xs leading-5 text-zinc-500">You’ll need to sign in to Nightlife KE to send a private message. Advertising payments are arranged directly with Imfezi; there is no advertising checkout on this page.</p>
    </section>
    <p className="mt-8 text-sm text-zinc-500">Nightlife KE is a product of Imfezi Solutions.</p>
  </main>
}
