import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AffiliateCopyLink from './copy-link'

export default async function AffiliatePage() {
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (!userId) redirect('/login')
  const { data: link } = await (supabase as any).from('affiliate_links').select('code,label,active').eq('owner_user_id', userId).eq('active', true).maybeSingle()
  if (!link) redirect('/community')
  const url = `https://nightlife.co.ke/?ref=${link.code}`
  return <main className="noise flex min-h-screen items-center justify-center px-5 py-12">
    <section className="glass w-full max-w-2xl rounded-3xl border border-fuchsia-300/20 p-8 sm:p-10">
      <p className="text-xs font-black uppercase tracking-[.25em] text-fuchsia-300">Nightlife KE affiliate programme</p>
      <h1 className="mt-3 text-3xl font-black sm:text-4xl">Your referral link is ready.</h1>
      <p className="mt-4 leading-7 text-zinc-300">Share this unique link with friends, followers and your audience. You earn <strong className="text-fuchsia-200">KES 10</strong> for every new member who completes registration through your link.</p>
      <AffiliateCopyLink url={url}/>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-black/20 p-4"><p className="text-xs text-zinc-500">Reward per successful signup</p><p className="mt-1 text-2xl font-black text-fuchsia-200">KES 10</p></div>
        <div className="rounded-2xl bg-black/20 p-4"><p className="text-xs text-zinc-500">Attribution window</p><p className="mt-1 text-2xl font-black">30 days</p></div>
      </div>
      <p className="mt-5 text-xs leading-6 text-zinc-500">Only unique new accounts that complete profile setup qualify. Link clicks and repeat or self-referrals do not earn commission. Your cumulative referrals and earnings are monitored by Nightlife KE.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href="/community" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold">Go to Nightlife KE</Link><a href={url} target="_blank" rel="noreferrer" className="rounded-xl border border-fuchsia-300/30 px-5 py-3 text-sm font-semibold text-fuchsia-200">Preview referral page</a></div>
    </section>
  </main>
}
