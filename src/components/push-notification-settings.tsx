'use client'
import {useState} from 'react'
export default function PushNotificationSettings(){
 const[busy,setBusy]=useState(false),[enabled,setEnabled]=useState(false),[notice,setNotice]=useState('')
 async function enable(){
  setBusy(true);setNotice('')
  try{
   if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw new Error('This browser does not support web push notifications.')
   const permission=await Notification.requestPermission()
   if(permission!=='granted')throw new Error('Notifications were not allowed. You can change this in your browser settings.')
   const registration=await navigator.serviceWorker.ready
   const key=process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
   if(!key)throw new Error('Push delivery is not configured yet. The app needs its VAPID public key before this device can subscribe.')
   const padding='='.repeat((4-key.length%4)%4)
   const raw=atob((key+padding).replace(/-/g,'+').replace(/_/g,'/'))
   const applicationServerKey=Uint8Array.from(raw,c=>c.charCodeAt(0))
   const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey})
   const response=await fetch('/api/push/subscription',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subscription})})
   const result=await response.json()
   if(!response.ok)throw new Error(result.error||'Could not save notification subscription.')
   setEnabled(true);setNotice('This device is subscribed. Message alerts will start once server-side push delivery is configured.')
  }catch(e){setNotice(e instanceof Error?e.message:'Could not enable notifications.')}finally{setBusy(false)}
 }
 async function disable(){
  setBusy(true);setNotice('')
  try{
   const registration=await navigator.serviceWorker.ready
   const subscription=await registration.pushManager.getSubscription()
   if(subscription){
    await fetch('/api/push/subscription',{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:subscription.endpoint})})
    await subscription.unsubscribe()
   }
   setEnabled(false);setNotice('Push notifications are disabled on this device.')
  }catch(e){setNotice(e instanceof Error?e.message:'Could not disable notifications.')}finally{setBusy(false)}
 }
 return <section className="glass mt-8 rounded-2xl p-5"><h2 className="text-lg font-bold">Phone notifications</h2><p className="mt-2 text-sm text-zinc-400">Choose whether this device may receive Nightlife KE message alerts. Your browser will ask for permission.</p><div className="mt-4 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={enable} className="rounded-xl bg-lime-300 px-4 py-3 text-sm font-bold text-black disabled:opacity-50">{busy?'Working…':'Enable notifications'}</button><button type="button" disabled={busy} onClick={disable} className="rounded-xl border border-white/15 px-4 py-3 text-sm disabled:opacity-50">Disable on this device</button></div>{notice&&<p role="status" className="mt-3 text-xs text-zinc-300">{notice}</p>}</section>
}
