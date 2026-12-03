"use client"
import {useEffect,useState} from 'react'
import {createClient} from '@/lib/supabase/client'
type Request={id:string;user_id:string;reason:string|null;status:string;requested_at:string}
export default function DeletionRequests(){
 const db=createClient() as any,[rows,setRows]=useState<Request[]>([]),[notice,setNotice]=useState(''),[busy,setBusy]=useState('')
 async function load(){const{data,error}=await db.from('account_deletion_requests').select('id,user_id,reason,status,requested_at').order('requested_at',{ascending:false}).limit(50);if(error)setNotice(error.message);else setRows(data||[])}
 useEffect(()=>{void load()},[])
 async function setStatus(id:string,status:string){setBusy(id);const{error}=await db.from('account_deletion_requests').update({status,updated_at:new Date().toISOString()}).eq('id',id);setNotice(error?.message||'Request updated.');await load();setBusy('')}
 async function processDeletion(id:string){
  if(!window.confirm('Permanently delete this user account and its uploaded social-media files? This cannot be undone.'))return
  setBusy(id);setNotice('')
  try{const response=await fetch('/api/admin/deletion-requests/'+id+'/process',{method:'POST'}),data=await response.json();if(!response.ok)throw new Error(data.error||'Deletion failed.');setNotice(data.message||'Account deleted.');await load()}
  catch(error){setNotice(error instanceof Error?error.message:'Deletion failed.')}
  finally{setBusy('')}
 }
 return <section className="glass mt-10 rounded-3xl p-6"><h2 className="text-2xl font-black">Account deletion requests</h2><p className="mt-2 text-sm text-zinc-400">Processing permanently removes the account and files in its social-media storage folder. The Super Admin must complete MFA. A minimal audit event is retained; backups may age out under the configured backup retention cycle.</p><div className="mt-4 space-y-3">{rows.map(r=><article key={r.id} className="rounded-xl border border-white/10 p-4"><p className="text-xs text-zinc-400">Account reference: {r.user_id.slice(0,8)} · {new Date(r.requested_at).toLocaleString()}</p><p className="mt-2 text-sm">{r.reason||'No reason provided.'}</p><p className="mt-2 text-xs text-zinc-400">Status: <span className="capitalize">{r.status}</span></p><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={()=>setStatus(r.id,'reviewing')} disabled={busy===r.id||r.status==='reviewing'} className="rounded-lg border border-white/10 px-3 py-2 text-xs disabled:opacity-30">Mark reviewing</button><button type="button" onClick={()=>setStatus(r.id,'cancelled')} disabled={busy===r.id||r.status==='cancelled'} className="rounded-lg border border-white/10 px-3 py-2 text-xs disabled:opacity-30">Cancel request</button><button type="button" onClick={()=>processDeletion(r.id)} disabled={busy===r.id||!['requested','reviewing'].includes(r.status)} className="rounded-lg bg-red-500/15 px-3 py-2 text-xs font-bold text-red-200 disabled:opacity-30">{busy===r.id?'Processing…':'Process & delete account'}</button></div></article>)}{!rows.length&&<p className="text-sm text-zinc-500">No account deletion requests.</p>}</div>{notice&&<p role="status" className="mt-3 text-sm text-lime-200">{notice}</p>}</section>
}
