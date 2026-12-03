'use client'

import { useState } from 'react'

export default function ClubLocationFields({ initialLatitude='', initialLongitude='', initialLabel='' }: {initialLatitude?:string|number;initialLongitude?:string|number;initialLabel?:string}){
 const [lat,setLat]=useState(String(initialLatitude||''))
 const [lng,setLng]=useState(String(initialLongitude||''))
 const [label,setLabel]=useState(initialLabel)
 const [message,setMessage]=useState('')
 function locate(){
  if(!navigator.geolocation){setMessage('Location is not supported by this browser.');return}
  setMessage('Getting your location…')
  navigator.geolocation.getCurrentPosition(pos=>{setLat(String(pos.coords.latitude));setLng(String(pos.coords.longitude));setMessage('Location added. Save the club settings to publish it nearby.')},()=>setMessage('Location permission was denied or unavailable.'),{enableHighAccuracy:false,timeout:15000,maximumAge:60000})
 }
 return <div className="rounded-xl border border-white/10 bg-white/[.02] p-4">
  <p className="text-sm font-semibold text-zinc-200">Venue location <span className="text-xs font-normal text-zinc-500">(optional, for Nearby discovery)</span></p>
  <input type="hidden" name="latitude" value={lat}/><input type="hidden" name="longitude" value={lng}/>
  <label className="mt-3 block text-xs text-zinc-400">Location name or landmark<input name="location_label" value={label} onChange={e=>setLabel(e.target.value)} maxLength={100} placeholder="e.g. Westlands, Nairobi" className="mt-2 w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 text-sm text-white"/></label>
  <div className="mt-3 flex flex-wrap items-center gap-3"><button type="button" onClick={locate} className="rounded-lg border border-lime-300/30 px-4 py-2 text-xs font-semibold text-lime-200">Use this device’s location</button><span className="text-xs text-zinc-500">{lat&&lng?'Coordinates added':message}</span></div>
  {message&&<p className="mt-2 text-xs text-zinc-500">{message}</p>}
  <p className="mt-2 text-xs text-zinc-500">Only the distance and label are shown to people scanning nearby; exact coordinates are not returned.</p>
 </div>
}
