import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AffiliateCopyLink from './copy-link'
import { activateAffiliate, saveAffiliatePayoutPhone } from './actions'

export default async function AffiliatePage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claims } = await supabase.auth.getClaims()
  const userId = claims?.claims?.sub
  if (!userId) redirect('/login?next=/affiliate')

  const { data: programSettings } = await (supabase as any).from('affiliate_program_settings').select('enabled,allow_new_affiliates,commission_kes').eq('singleton', true).maybeSingle()
  const currentCommission = Number(programSettings?.commission_kes ?? 10)

  const { data: link } = await (supabase as any)
    .from('affiliate_links')
    .select('id,code,label,active,payout_phone')
    .eq('owner_user_id', userId)
    .maybeSingle()

  if (!link) {
    return <main className="noise flex min-h-screen items-center justify-center px-5 py-12">
      <section className="glass w-full max-w-2xl rounded-3xl border border-fuchsia-300/20 p-8 sm:p-10">
        <p className="text-xs font-black uppercase tracking-[.25em] text-fuchsia-300">Nightlife KE affiliate programme</p>
        <h1 className="mt-3 text-3xl font-black sm:text-4xl">Use your existing account.</h1>
        <p className="mt-4 leading-7 text-zinc-300">You do not need to create another Nightlife KE account. Activate the affiliate programme on this account to receive your personal referral link and earn <strong className="text-fuchsia-200">KES {currentCommission.toLocaleString()}</strong> for every new member who completes registration through it.</p>
        {params.error === 'paused' && <p role="status" className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100">The affiliate programme is temporarily paused by Nightlife KE. Please check again later.</p>}{params.error === 'closed' && <p role="status" className="mt-5 rounded-xl border border-amber-300/20 bg-amber-300/10 p-3 text-sm text-amber-100">New affiliate registrations are currently closed. Existing affiliate accounts are not affected.</p>}{params.error && !['paused','closed'].includes(params.error) && <p role="alert" className="mt-5 rounded-xl border border-red-400/20 bg-red-400/10 p-3 text-sm text-red-200">We could not activate your affiliate account. Please try again. If it continues, contact Imfezi Solutions.</p>}
        {programSettings?.enabled && programSettings?.allow_new_affiliates ? <form action={activateAffiliate} className="mt-7"><button type="submit" className="w-full rounded-xl bg-fuchsia-300 px-6 py-4 font-black text-black hover:bg-fuchsia-200">Activate affiliate account →</button></form> : <p className="mt-6 rounded-xl border border-white/10 p-4 text-sm text-zinc-400">{!programSettings?.enabled ? 'The affiliate programme is currently paused.' : 'New affiliate registrations are currently closed.'}</p>}
        <p className="mt-5 text-xs leading-6 text-zinc-500">Your existing Nightlife KE profile stays the same. No new account or profile registration is required.</p>
        <Link href="/community" className="mt-6 inline-block text-sm text-zinc-400 hover:text-white">Back to Nightlife KE</Link>
      </section>
    </main>
  }

  if (!link.active) {
    return <main className="noise flex min-h-screen items-center justify-center px-5 py-12"><section className="glass w-full max-w-xl rounded-3xl p-8">
      <h1 className="text-2xl font-black">Activate your affiliate link</h1>
      <p className="mt-3 text-zinc-300">Your previous affiliate link is currently inactive. You can reactivate it and keep the same referral code.</p>
      <form action={activateAffiliate} className="mt-6"><button className="rounded-xl bg-fuchsia-300 px-6 py-3 font-bold text-black">Reactivate affiliate link</button></form>
    </section></main>
  }

  const [{ data: referrals, count: referralCount }, { data: profile }] = await Promise.all([
    (supabase as any).from('affiliate_signups').select('id,signed_up_at,commission_kes', { count: 'exact' }).eq('affiliate_link_id', link.id).order('signed_up_at', { ascending: false }),
    (supabase as any).from('profiles').select('username,display_name').eq('id', userId).maybeSingle(),
  ])
  const successfulReferrals = referralCount ?? referrals?.length ?? 0
  const totalEarnings = (referrals ?? []).reduce((sum: number, item: any) => sum + Number(item.commission_kes ?? 10), 0)
  const url = `https://nightlife.co.ke/?ref=${link.code}`
  return <main className="noise flex min-h-screen items-center justify-center px-5 py-12">
    <section className="glass w-full max-w-2xl rounded-3xl border border-fuchsia-300/20 p-8 sm:p-10">
      <p className="text-xs font-black uppercase tracking-[.25em] text-fuchsia-300">Nightlife KE affiliate programme</p>
      <h1 className="mt-3 text-3xl font-black sm:text-4xl">Your affiliate account</h1>
      <p className="mt-2 text-sm text-zinc-400">{profile?.display_name || profile?.username || "Nightlife KE member"} · Your performance overview</p>
      <p className="mt-4 leading-7 text-zinc-300">Share this unique link with friends, followers and your audience. You earn <strong className="text-fuchsia-200">KES {currentCommission.toLocaleString()}</strong> for every new member who completes registration through your link.</p>
      <AffiliateCopyLink url={url}/>{!programSettings?.enabled && <p role="status" className="mt-4 rounded-xl border border-amber-300/20 bg-amber-300/10 p-4 text-sm text-amber-100">Affiliate marketing is temporarily paused. Your referral link and previous earnings are preserved, but new referrals will not be credited until the programme resumes.</p>}
      <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-5">
        <h2 className="text-lg font-bold">Payment details</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-400">Add the M-Pesa number where you would like to receive affiliate payments. You can update it whenever it changes.</p>
        {params.saved === 'phone' && <p role="status" className="mt-3 text-sm text-emerald-300">Payment number saved.</p>}
        {params.error === 'phone' && <p role="alert" className="mt-3 text-sm text-red-300">We could not save that number. Enter a valid Kenyan mobile number, such as 0712345678 or 254712345678.</p>}
        <form action={saveAffiliatePayoutPhone} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input name="payout_phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={link.payout_phone || ''} placeholder="e.g. 0712345678" required className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white" aria-label="M-Pesa payment phone number" />
          <button type="submit" className="rounded-xl bg-fuchsia-300 px-5 py-3 text-sm font-bold text-black">Save payment number</button>
        </form>
        <p className="mt-3 text-xs leading-5 text-zinc-500">Your number is collected for affiliate payment purposes and is not displayed on your public profile. Affiliate payments are processed weekly to the M-Pesa number saved here. Keep it up to date.</p>
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-black/20 p-4"><p className="text-xs text-zinc-500">Successful referrals</p><p className="mt-1 text-2xl font-black">{successfulReferrals.toLocaleString()}</p></div>
        <div className="rounded-2xl bg-black/20 p-4"><p className="text-xs text-zinc-500">Cumulative earnings</p><p className="mt-1 text-2xl font-black text-fuchsia-200">KES {totalEarnings.toLocaleString()}</p></div>
        <div className="rounded-2xl bg-black/20 p-4"><p className="text-xs text-zinc-500">Current reward per successful signup</p><p className="mt-1 text-2xl font-black text-fuchsia-200">KES {currentCommission.toLocaleString()}</p></div>
        <div className="rounded-2xl bg-black/20 p-4"><p className="text-xs text-zinc-500">Attribution window</p><p className="mt-1 text-2xl font-black">30 days</p></div>
      </div>
      <p className="mt-5 text-xs leading-6 text-zinc-500">Only unique new accounts that complete profile setup qualify. Link clicks and repeat or self-referrals do not earn commission. Affiliate payouts are processed weekly to your saved M-Pesa number. The earnings shown are your cumulative commissions, not a confirmation that a payment has already been sent.</p>
      <div className="mt-7 flex flex-wrap gap-3"><Link href="/community" className="rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold">Go to Nightlife KE</Link><a href={url} target="_blank" rel="noreferrer" className="rounded-xl border border-fuchsia-300/30 px-5 py-3 text-sm font-semibold text-fuchsia-200">Preview referral page</a></div>
    </section>
  </main>
}
