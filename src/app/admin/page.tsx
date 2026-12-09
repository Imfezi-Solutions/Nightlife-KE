import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminMfaSetup from './role-management'
import ReportReview from './report-review'
import MusicReview from './music-review'
import OwnerControls from './owner-controls'
import AdminRevenue from './revenue-controls'
import AdminPostModeration from './post-moderation'
import DatabaseExport from './database-export'
import DeletionRequests from './deletion-requests'
import DatabaseSnapshot from './database-snapshot'
import { updateAffiliateProgramSettings } from './affiliate-actions'

export default async function AdminPage(){
 const supabase=await createClient()
 const {data:claims}=await supabase.auth.getClaims()
 const userId=claims?.claims?.sub
 if(!userId)redirect('/login')
 const {data:assignment}=await supabase.from('platform_admins').select('role').eq('user_id',userId).maybeSingle()
 if(!assignment)notFound()
 const role=assignment.role
 const {data:assurance}=await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
 const adminMfaReady=assurance?.currentLevel==='aal2'
 const {data:adminProfile}=await supabase.from('profiles').select('id,username,display_name,avatar_url,bio,created_at').eq('id',userId).maybeSingle()
 const canReview=['super_admin','platform_admin','moderator','support_admin'].includes(role)
 const canFinance=['super_admin','finance_admin'].includes(role)
 const canAudit=['super_admin','platform_admin'].includes(role)
 const canReviewMusic=['super_admin','platform_admin'].includes(role)
 const admin=supabase as any
 const [users,clubs,rooms,pendingReports,pendingPayments]=await Promise.all([
  admin.from('profiles').select('id',{count:'exact',head:true}),
  admin.from('clubs').select('id',{count:'exact',head:true}),
  admin.from('rooms').select('id',{count:'exact',head:true}),
  admin.from('club_reports').select('id',{count:'exact',head:true}).in('status',['open','reviewing']),
  admin.from('payment_intents').select('id',{count:'exact',head:true}).in('status',['pending','queued']),
 ])
 const [{data:reports},{data:payments},{data:audit},{data:pendingTracks}]=await Promise.all([
  canReview?admin.from('club_reports').select('id,club_id,reporter_id,reported_user_id,reason,details,status,created_at').order('created_at',{ascending:false}).limit(30):Promise.resolve({data:[]}),
  canFinance?admin.from('payment_intents').select('id,amount_kes,credits,status,external_reference,mpesa_receipt,created_at').order('created_at',{ascending:false}).limit(30):Promise.resolve({data:[]}),
  canAudit?admin.from('platform_audit_logs').select('id,actor_id,action,target_type,target_id,details,created_at').order('created_at',{ascending:false}).limit(20):Promise.resolve({data:[]}),
  canReviewMusic?admin.from('dj_queue').select('id,room_id,title,artist,source_type,rights_reference,created_at').eq('rights_status','pending').order('created_at',{ascending:false}).limit(30):Promise.resolve({data:[]}),
 ])
 const [{data:directoryProfiles},{data:managedClubs}]=role==='super_admin'?await Promise.all([
  admin.from('profiles').select('id,username,display_name,avatar_url,bio,created_at').order('created_at',{ascending:false}).limit(100),
  admin.from('clubs').select('id,name,slug,status,visibility,capacity,created_at,created_by').order('created_at',{ascending:false}).limit(100),
 ]):[{data:[]},{data:[]}]
 const [{data:affiliateLinks},{data:affiliateSignups},{data:affiliateSettings}]=role==='super_admin'?await Promise.all([
  admin.from('affiliate_links').select('id,owner_user_id,code,label,active,created_at,payout_phone').order('created_at',{ascending:false}),
  admin.from('affiliate_signups').select('id,affiliate_link_id,user_id,signed_up_at,commission_kes').order('signed_up_at',{ascending:false}),
  admin.from('affiliate_program_settings').select('enabled,allow_new_affiliates,commission_kes,updated_at').eq('singleton',true).maybeSingle(),
 ]):[{data:[]},{data:[]},{data:null}]
 const affiliateOwners=[...new Set((affiliateLinks??[]).map((item:any)=>item.owner_user_id).filter(Boolean))]
 const {data:affiliateProfiles}=affiliateOwners.length?await admin.from('profiles').select('id,username,display_name').in('id',affiliateOwners):{data:[]}
 const affiliateProfileMap=new Map<string,any>((affiliateProfiles??[]).map((p:any)=>[p.id,p] as [string,any]))
 const affiliateSignupMap=new Map<string,any[]>()
 for(const signup of affiliateSignups??[]){const list=affiliateSignupMap.get(signup.affiliate_link_id)??[];list.push(signup);affiliateSignupMap.set(signup.affiliate_link_id,list)}
 const affiliateTotalSignups=(affiliateSignups??[]).length
 const affiliateCommission=Number(affiliateSettings?.commission_kes??10)
 const affiliateTotalEarnings=(affiliateSignups??[]).reduce((sum:number,item:any)=>sum+Number(item.commission_kes??10),0)
 const stats=[['Users',users.count??0],['Clubs',clubs.count??0],['Rooms',rooms.count??0],['Open reports',pendingReports.count??0],['Pending payments',pendingPayments.count??0]]
 return <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 sm:px-6">
  {!adminMfaReady?<AdminMfaSetup/>:<><section className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{stats.map(([label,value])=><article key={label} className="glass rounded-2xl p-5"><p className="text-xs text-zinc-500">{label}</p><p className="mt-2 text-3xl font-black tabular-nums">{Number(value).toLocaleString()}</p></article>)}</section>
   {role === 'super_admin' && (
    <>
     <section className="glass mt-8 rounded-3xl border border-lime-300/20 p-6">
      <div className="flex flex-wrap items-center gap-4">
       {adminProfile?.avatar_url ? <img src={adminProfile.avatar_url} alt="Your profile" className="h-16 w-16 rounded-full object-cover" /> : <div className="grid h-16 w-16 place-items-center rounded-full bg-lime-300/10 text-2xl font-black text-lime-200">{(adminProfile?.display_name || adminProfile?.username || 'A')[0].toUpperCase()}</div>}
       <div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-[.2em] text-lime-300">Sole platform owner</p><h2 className="mt-1 text-2xl font-black">{adminProfile?.display_name || adminProfile?.username || 'Administrator'}</h2><p className="text-sm text-zinc-400">@{adminProfile?.username || 'profile setup pending'}</p></div>
       <span className="rounded-full border border-lime-300/30 px-3 py-2 text-xs font-bold text-lime-200">SUPER ADMIN</span>
      </div>
      <p className="mt-4 text-sm leading-6 text-zinc-400">This is the owner account for Nightlife KE. Administrator access is locked to this one verified account; no other administrator accounts can be added.</p>
      {adminProfile?.username && <Link href={`/profile/${adminProfile.username}`} className="mt-4 inline-flex rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold">View your public profile</Link>}
     </section>
     <section id="affiliate-performance" className="glass mt-8 rounded-3xl border border-fuchsia-300/20 p-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[.2em] text-fuchsia-300">Affiliate programme</p><h2 className="mt-2 text-2xl font-black">Marketer earnings</h2><p className="mt-1 text-sm text-zinc-400">KES {affiliateCommission.toLocaleString()} for each new successful profile registration.</p></div><div className="rounded-2xl bg-fuchsia-300/10 px-5 py-3"><p className="text-xs text-zinc-400">Total earned across affiliates</p><p className="mt-1 text-2xl font-black text-fuchsia-200">KES {affiliateTotalEarnings.toLocaleString()}</p><p className="text-xs text-zinc-400">{affiliateTotalSignups.toLocaleString()} successful referrals</p></div></div>
      <div className="mt-5 rounded-2xl border border-white/10 bg-black/20 p-5">
       <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-lg font-bold">Programme controls</h3><p className="mt-1 text-sm text-zinc-400">Start, continue or pause referrals, set the reward, and control new affiliate enrolments.</p></div><span className="rounded-full border border-white/10 px-3 py-1 text-xs font-bold">{affiliateSettings?.enabled?'Programme running':'Programme paused'}</span></div>
       <form action={updateAffiliateProgramSettings} className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="flex items-start gap-3 rounded-xl border border-white/10 p-3"><input type="checkbox" name="enabled" defaultChecked={affiliateSettings?.enabled??true} className="mt-1 h-4 w-4 accent-fuchsia-300"/><span><strong className="block text-sm">Affiliate marketing active</strong><span className="mt-1 block text-xs text-zinc-400">Turn off to pause all new referral attribution. Existing links and earnings history are kept.</span></span></label>
        <label className="flex items-start gap-3 rounded-xl border border-white/10 p-3"><input type="checkbox" name="allow_new_affiliates" defaultChecked={affiliateSettings?.allow_new_affiliates??true} className="mt-1 h-4 w-4 accent-fuchsia-300"/><span><strong className="block text-sm">Allow new affiliates to join</strong><span className="mt-1 block text-xs text-zinc-400">Turn off to stop new affiliate accounts while existing affiliates remain enrolled.</span></span></label>
        <label className="sm:col-span-2"><span className="mb-2 block text-sm font-semibold">Reward per successful signup (KES)</span><input type="number" name="commission_kes" min="0" max="10000" step="1" required defaultValue={affiliateCommission} className="w-full rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white sm:max-w-xs"/><span className="mt-1 block text-xs text-zinc-500">The new rate applies to future successful referrals only. Previously earned commissions remain unchanged.</span></label>
        <div className="sm:col-span-2"><button type="submit" className="rounded-xl bg-fuchsia-300 px-5 py-3 text-sm font-black text-black hover:bg-fuchsia-200">Save affiliate settings</button></div>
       </form>
      </div>
      <div className="mt-5 space-y-3">{(affiliateLinks??[]).length?(affiliateLinks??[]).map((link:any)=>{const referrals=affiliateSignupMap.get(link.id)??[];const owner=link.owner_user_id?affiliateProfileMap.get(link.owner_user_id):null;const shareUrl=`https://nightlife.co.ke/?ref=${link.code}`;return <article key={link.id} className="rounded-2xl border border-white/10 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-bold">{owner?.display_name||owner?.username||link.label}</p><p className="mt-1 text-xs text-zinc-500">{owner?.username?('@'+owner.username+' · '):''}{link.code}</p><a href={shareUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block break-all text-xs text-fuchsia-200 underline">{shareUrl}</a></div><span className={`rounded-full border px-3 py-1 text-xs ${link.active?'border-lime-300/30 text-lime-200':'border-white/10 text-zinc-500'}`}>{link.active?'Active':'Paused'}</span></div>
       <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="rounded-xl bg-black/20 p-3"><p className="text-xs text-zinc-500">Successful signups</p><p className="mt-1 text-xl font-black">{referrals.length.toLocaleString()}</p></div><div className="rounded-xl bg-black/20 p-3"><p className="text-xs text-zinc-500">Cumulative earnings</p><p className="mt-1 text-xl font-black text-fuchsia-200">KES {(referrals.reduce((sum:any,item:any)=>sum+Number(item.commission_kes??10),0)).toLocaleString()}</p></div><div className="rounded-xl bg-black/20 p-3"><p className="text-xs text-zinc-500">M-Pesa payout number</p><p className="mt-1 break-all text-lg font-bold text-white">{link.payout_phone||'Not provided yet'}</p></div></div>
      </article>}) : <p className="rounded-xl border border-white/10 p-5 text-sm text-zinc-500">No affiliate links have been issued yet.</p>}</div>
      <p className="mt-4 text-xs text-zinc-500">Affiliate payouts are processed weekly to the saved M-Pesa numbers. Payment numbers are visible only to the super-admin account for payout processing. Pausing the programme stops new referral credits; it does not erase existing earnings.</p>
     </section>
     <OwnerControls profile={adminProfile as any} users={(directoryProfiles ?? []) as any} clubs={(managedClubs ?? []) as any} />
     <AdminRevenue />
     <AdminPostModeration />
     <DatabaseExport />
     <DeletionRequests />
     <DatabaseSnapshot />
    </>
   )}
  {canReview&&<section className="mt-10"><h2 className="mb-4 text-2xl font-black">Moderation queue</h2><ReportReview reports={reports??[]}/></section>}
  {canReviewMusic&&<section className="mt-10"><h2 className="mb-4 text-2xl font-black">Music rights review</h2><MusicReview tracks={pendingTracks??[]}/></section>}
  {canFinance&&<section className="mt-10"><h2 className="mb-4 text-2xl font-black">Payment review</h2><div className="overflow-hidden rounded-2xl border border-white/10">{!payments?.length?<p className="p-5 text-sm text-zinc-500">No payment intents yet.</p>:payments.map((payment:any)=><article key={payment.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-white/5 p-4 last:border-0"><div><p className="font-semibold">KES {payment.amount_kes.toLocaleString()} · {payment.credits.toLocaleString()} credits</p><p className="mt-1 text-xs text-zinc-500">{payment.external_reference} · {new Date(payment.created_at).toLocaleString()}</p>{payment.mpesa_receipt&&<p className="mt-1 text-xs text-zinc-400">M-Pesa receipt: {payment.mpesa_receipt}</p>}</div><span className="rounded-full bg-white/5 px-3 py-1 text-xs capitalize text-zinc-300">{payment.status}</span></article>)}</div></section>}
  {canAudit&&<section className="mt-10"><h2 className="mb-4 text-2xl font-black">Audit trail</h2><div className="overflow-hidden rounded-2xl border border-white/10">{!audit?.length?<p className="p-5 text-sm text-zinc-500">No administrative actions recorded yet.</p>:audit.map((item:any)=><article key={item.id} className="border-b border-white/5 p-4 last:border-0"><p className="text-sm font-semibold">{item.action}</p><p className="mt-1 text-xs text-zinc-500">{item.actor_id.slice(0,8)} · {item.target_type} · {new Date(item.created_at).toLocaleString()}</p></article>)}</div></section>}
 </>}
 </main>
}
