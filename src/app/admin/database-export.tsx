"use client"
import {useState} from 'react'

export default function DatabaseExport(){
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  async function download(){
    setBusy(true);setNotice('')
    try{
      const response=await fetch('/api/admin/backup',{method:'GET',cache:'no-store'})
      if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body.error||'Export failed.')}
      const blob=await response.blob()
      const url=URL.createObjectURL(blob)
      const anchor=document.createElement('a')
      anchor.href=url
      anchor.download='nightlife-ke-data-snapshot.json'
      document.body.appendChild(anchor);anchor.click();anchor.remove()
      URL.revokeObjectURL(url)
      setNotice('Data snapshot downloaded. Store it somewhere secure.')
    }catch(error){setNotice(error instanceof Error?error.message:'Could not download data snapshot.')}
    finally{setBusy(false)}
  }
  return <section className="glass mt-10 rounded-3xl border border-lime-300/20 p-6">
    <p className="text-xs font-black uppercase tracking-[.2em] text-lime-300">Data protection</p>
    <h2 className="mt-2 text-2xl font-black">Save a Nightlife KE data snapshot</h2>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-400">Download a JSON snapshot of selected platform records. This requires your Super Admin account and fresh MFA verification. Private messages, authentication credentials, session tokens and uploaded file bytes are excluded.</p>
    <button onClick={download} disabled={busy} className="mt-5 rounded-xl bg-lime-300 px-5 py-3 font-bold text-black disabled:opacity-50">{busy?'Preparing export…':'Download data snapshot'}</button>
    {notice&&<p role="status" className="mt-3 text-sm text-zinc-300">{notice}</p>}
    <p className="mt-3 text-xs text-zinc-500">Not a full Supabase backup: schema, auth accounts and Storage objects require Supabase’s managed backup/export tools. Export is capped at 10,000 rows per table.</p>
  </section>
}
