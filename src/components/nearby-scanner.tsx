'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

type Person = { id:string; username:string; display_name:string; avatar_url:string|null; bio:string|null; distance_km:number }
type Club = { id:string; name:string; description:string|null; location_label:string|null; county_name:string; distance_km:number }
export default function NearbyScanner(){
 const [radius,setRadius]=useState('5')
 const [discoverable,setDiscoverable]=useState(false)
 const [loading,setLoading]=useState(false)
 const [scanStage,setScanStage]=useState<'idle'|'locating'|'searching'>('idle')
 const [error,setError]=useState('')
 const [people,setPeople]=useState<Person[]>([])
 const [clubs,setClubs]=useState<Club[]>([])
 const [scanned,setScanned]=useState(false)
 const [locationPrompt,setLocationPrompt]=useState(false)
 const [permissionState,setPermissionState]=useState<'checking'|'prompt'|'granted'|'denied'>('checking')
 const [requestingLocation,setRequestingLocation]=useState(false)

 useEffect(()=>{
  let active=true
  let permissionStatus: PermissionStatus|undefined
  const syncPermission=()=>{
   if(!active||!permissionStatus)return
   const state=permissionStatus.state
   setPermissionState(state==='granted'?'granted':state==='denied'?'denied':'prompt')
   setLocationPrompt(state!=='granted')
  }
  if(!('permissions' in navigator)){
   setPermissionState('prompt')
   setLocationPrompt(true)
   return ()=>{active=false}
  }
  const requestNativePermission=()=>{
   if(!active||!('geolocation' in navigator))return
   // Calling the Geolocation API makes Chrome/Google show its native
   // site permission prompt when the permission is still undecided.
   navigator.geolocation.getCurrentPosition(()=>{
    if(!active)return
    setPermissionState('granted')
    setLocationPrompt(false)
   },err=>{
    if(!active)return
    setPermissionState(err.code===1?'denied':'prompt')
    // Show the in-app help only if Chrome permission was denied or
    // the browser could not complete the location request.
    setLocationPrompt(true)
   },{enableHighAccuracy:false,timeout:60000,maximumAge:120000})
  }
  navigator.permissions.query({name:'geolocation'}).then(status=>{
   if(!active)return
   permissionStatus=status
   syncPermission()
   status.addEventListener('change',syncPermission)
   if(status.state==='prompt')requestNativePermission()
  }).catch(()=>{
   if(active)requestNativePermission()
  })
  return ()=>{active=false;permissionStatus?.removeEventListener('change',syncPermission)}
 },[])

 function allowLocation(){
  if(!('geolocation' in navigator)){setError('This browser does not support location access.');return}
  setRequestingLocation(true)
  navigator.geolocation.getCurrentPosition(()=>{
   setPermissionState('granted')
   setLocationPrompt(false)
   setRequestingLocation(false)
   setError('')
  },err=>{
   setRequestingLocation(false)
   setPermissionState(err.code===1?'denied':'prompt')
   setError(err.code===1?'Location permission was not granted. You can enable it in your browser or phone settings and try again.':'Could not get your location. Please try again.')
  },{enableHighAccuracy:false,timeout:60000,maximumAge:120000})
 }
 async function scan(){
  setError('')
  if(!('geolocation' in navigator)){setError('This browser does not support location scanning.');return}
  setLoading(true)
  setScanStage('locating')
  try{
   const position=await new Promise<GeolocationPosition>((resolve,reject)=>{
    navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:false,timeout:60000,maximumAge:120000})
   })
   setPermissionState('granted')
   setLocationPrompt(false)
   setScanStage('searching')
   const controller=new AbortController()
   const timeoutId=window.setTimeout(()=>controller.abort(),12000)
   let response:Response
   try{
    response=await fetch('/api/nearby',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({latitude:position.coords.latitude,longitude:position.coords.longitude,radiusKm:Number(radius),discoverable}),signal:controller.signal,cache:'no-store'})
   }finally{
    window.clearTimeout(timeoutId)
   }
   const data=await response.json().catch(()=>null)
   if(!response.ok)throw new Error(data?.error||`Nearby search failed (HTTP ${response.status}). Please try again.`)
   if(!data||!Array.isArray(data.people)||!Array.isArray(data.clubs))throw new Error('Nearby returned an unexpected response. Please try again.')
   setPeople(data.people)
   setClubs(data.clubs)
   setScanned(true)
  }catch(e){
   if(e && typeof e==='object' && 'code' in e){
    const locationError=e as GeolocationPositionError
    setError(locationError.code===1?'Location permission is off. Allow location access in your browser or phone settings to scan nearby.':locationError.code===3?'Your phone has not returned a location yet. Move near a window or outdoors, make sure Location is on, then try again. You can also wait a little longer for GPS.':'Could not determine your location. Check that your phone location is on and try again.')
   }else if(e instanceof Error&&e.name==='AbortError'){
    setError('The nearby search took too long to respond. Your location permission is okay; please try scanning again.')
   }else{
    setError(e instanceof Error?e.message:'Could not scan nearby. Please try again.')
   }
  }finally{
   setLoading(false)
   setScanStage('idle')
  }
 }
 return <div className="mt-8 space-y-8">
  {locationPrompt&&<div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-5 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="nearby-location-title">
   <div className="w-full max-w-md rounded-3xl border border-lime-300/20 bg-[#151720] p-7 shadow-2xl">
    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-lime-300/10 text-2xl" aria-hidden="true">⌖</div>
    <p className="mt-5 text-xs font-bold uppercase tracking-[.22em] text-lime-300">Nearby discovery</p>
    <h2 id="nearby-location-title" className="mt-2 text-2xl font-black">Allow location to find your scene</h2>
    <p className="mt-3 text-sm leading-6 text-zinc-300">Nightlife KE uses your location to find clubs and people around you. Your exact location is not shown to other members, and you can keep your own nearby visibility turned off.</p>
    {permissionState==='denied'&&<p className="mt-4 rounded-xl bg-amber-300/10 p-3 text-xs leading-5 text-amber-100">Location is blocked in your browser or phone settings. Change the site permission to Allow, then tap Try again.</p>}
    <button type="button" onClick={allowLocation} disabled={requestingLocation} className="mt-6 w-full rounded-xl bg-lime-300 px-5 py-3.5 font-bold text-black disabled:opacity-60">{requestingLocation?'Requesting permission…':permissionState==='denied'?'Try again':'Allow location'}</button>
    <button type="button" onClick={()=>setLocationPrompt(false)} className="mt-3 w-full rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-zinc-300">Not now</button>
   </div>
  </div>}
  <section className="glass rounded-3xl p-6 sm:p-8">
   <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.22em] text-lime-300">Location discovery</p><h2 className="mt-2 text-2xl font-black">Scan your surroundings</h2><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">Use your current location to find public clubs and members who have chosen to be discoverable nearby.</p></div><span className="rounded-full border border-lime-300/20 bg-lime-300/5 px-3 py-2 text-xs text-lime-200">Private by default</span></div>
   <div className="mt-6 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
    <label className="block text-sm font-semibold text-zinc-300">Search radius<select value={radius} onChange={e=>setRadius(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-[#11131b] px-4 py-3"><option value="1">Within 1 km</option><option value="5">Within 5 km</option><option value="10">Within 10 km</option><option value="25">Within 25 km</option></select></label>
    <label className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-white/[.03] px-4 py-3 text-sm text-zinc-200"><input type="checkbox" checked={discoverable} onChange={e=>setDiscoverable(e.target.checked)} className="h-4 w-4 accent-lime-300"/><span><b className="block">Show me nearby</b><span className="text-xs text-zinc-500">Let opted-in members see you</span></span></label>
    <button onClick={scan} disabled={loading} className="rounded-xl bg-lime-300 px-6 py-3 font-bold text-black disabled:opacity-60">{loading?(scanStage==='locating'?'Getting your location…':'Finding people & clubs…'):'Scan nearby'}</button>
   </div>
   <p className="mt-4 text-xs leading-5 text-zinc-500">Your exact location is used to calculate distances and is never shown to other members. Nearby visibility is off unless you turn it on. Presence expires after 30 minutes and is refreshed when you scan again.</p>
   {loading&&<p className="mt-4 text-sm text-lime-200" role="status">{scanStage==='locating'?'Getting a GPS location from your phone…':'Location found. Searching for nearby people and clubs…'}</p>}
   {error&&<p role="alert" className="mt-4 rounded-xl border border-red-300/20 bg-red-300/5 p-3 text-sm text-red-200">{error}</p>}
  </section>
  {scanned&&<>
   <section><div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-black">People nearby</h2><span className="text-sm text-zinc-500">{people.length} found</span></div><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {people.map(p=><article key={p.id} className="glass rounded-2xl p-5"><div className="flex items-center gap-3">{p.avatar_url?<img src={p.avatar_url} alt="" className="h-12 w-12 rounded-full object-cover"/>:<div className="grid h-12 w-12 place-items-center rounded-full bg-lime-300/10 font-bold text-lime-200">{(p.display_name||'N')[0].toUpperCase()}</div>}<div className="min-w-0"><Link href={'/profile/'+p.username} className="font-bold hover:text-lime-200">{p.display_name}</Link><p className="text-xs text-zinc-500">@{p.username}</p></div></div>{p.bio&&<p className="mt-3 line-clamp-2 text-sm text-zinc-400">{p.bio}</p>}<div className="mt-4 flex items-center justify-between"><span className="text-xs text-lime-200">{p.distance_km} km away</span><Link href={'/profile/'+p.username} className="text-sm font-semibold text-lime-200">View profile →</Link></div></article>)}
    {!people.length&&<p className="rounded-2xl border border-white/10 p-5 text-sm text-zinc-400 sm:col-span-2 lg:col-span-3">No discoverable members in this radius right now. Try a wider radius or check back later.</p>}
   </div></section>
   <section><div className="flex items-center justify-between gap-3"><h2 className="text-2xl font-black">Clubs nearby</h2><span className="text-sm text-zinc-500">{clubs.length} found</span></div><div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
    {clubs.map(c=><article key={c.id} className="glass rounded-2xl p-5"><p className="text-xs font-bold uppercase tracking-wider text-lime-300">{c.county_name}</p><h3 className="mt-2 text-xl font-bold">{c.name}</h3><p className="mt-2 text-sm text-zinc-400">{c.description||'A public Nightlife KE club.'}</p><p className="mt-4 text-xs text-zinc-500">{c.location_label||'Nearby venue'} · {c.distance_km} km away</p><Link href={'/clubs/'+c.id} className="mt-4 inline-flex rounded-lg bg-lime-300 px-4 py-2 text-sm font-bold text-black">View club</Link></article>)}
    {!clubs.length&&<p className="rounded-2xl border border-white/10 p-5 text-sm text-zinc-400 sm:col-span-2 lg:col-span-3">No clubs with a saved location were found in this radius. Club owners can add their venue location in Club settings.</p>}
   </div></section>
  </>}
 </div>
}
