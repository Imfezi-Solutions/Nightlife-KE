'use client'

import {useEffect,useRef,useState} from 'react'
import {usePathname} from 'next/navigation'

export default function ChatMusicPlayer(){
 const pathname=usePathname()
 const input=useRef<HTMLInputElement>(null),audio=useRef<HTMLAudioElement>(null)
 const [url,setUrl]=useState(''),[name,setName]=useState(''),[playing,setPlaying]=useState(false)
 const [volume,setVolume]=useState(0.65),[position,setPosition]=useState(0),[duration,setDuration]=useState(0),[minimized,setMinimized]=useState(false)
 useEffect(()=>()=>{if(url.startsWith('blob:'))URL.revokeObjectURL(url)},[url])
 useEffect(()=>{if(audio.current)audio.current.volume=volume},[volume])
 function choose(file?:File){
  if(!file||!file.type.startsWith('audio/'))return
  const next=URL.createObjectURL(file)
  setUrl(old=>{if(old.startsWith('blob:'))URL.revokeObjectURL(old);return next})
  setName(file.name);setPosition(0);setPlaying(false)
 }
 async function toggle(){
  if(!audio.current)return
  if(playing){audio.current.pause();setPlaying(false)}
  else{try{await audio.current.play();setPlaying(true)}catch{setPlaying(false)}}
 }
 function seek(value:number){if(audio.current&&Number.isFinite(value)){audio.current.currentTime=value;setPosition(value)}}
 // Messaging should have a clean, unobstructed conversation view.
 if(pathname.startsWith('/messages'))return null
 if(!url)return <div className="fixed bottom-4 right-4 z-[80] flex items-center gap-2 rounded-full border border-fuchsia-300/20 bg-[#11131b]/95 p-2 pl-4 text-white shadow-xl backdrop-blur"><span className="text-xs text-zinc-300">Music while you chat</span><button type="button" onClick={()=>input.current?.click()} className="rounded-full bg-fuchsia-300 px-4 py-2 text-xs font-bold text-black">Choose music</button><input ref={input} type="file" accept="audio/*" className="hidden" onChange={e=>choose(e.target.files?.[0])}/></div>
 return <aside className="fixed bottom-3 left-3 right-3 z-[80] mx-auto max-w-3xl rounded-2xl border border-fuchsia-300/20 bg-[#11131b]/95 p-3 text-white shadow-2xl backdrop-blur">
  <audio ref={audio} src={url} onTimeUpdate={()=>setPosition(audio.current?.currentTime||0)} onLoadedMetadata={()=>setDuration(audio.current?.duration||0)} onEnded={()=>setPlaying(false)} onPause={()=>setPlaying(false)} onPlay={()=>setPlaying(true)}/>
  <div className="flex items-center gap-3">
   <button type="button" onClick={toggle} aria-label={playing?'Pause music':'Play music'} className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-fuchsia-300 font-black text-black">{playing?'Ⅱ':'▶'}</button>
   <div className="min-w-0 flex-1"><p className="text-[10px] font-bold uppercase tracking-widest text-fuchsia-200">Listen while you chat</p><p className="truncate text-xs text-zinc-300">{name}</p></div>
   <button type="button" onClick={()=>input.current?.click()} className="rounded-lg border border-white/10 px-3 py-2 text-xs">Change</button>
   <button type="button" onClick={()=>setMinimized(v=>!v)} aria-label={minimized?'Expand music player':'Minimize music player'} className="rounded-lg border border-white/10 px-3 py-2 text-xs">{minimized?'Expand':'−'}</button>
   <button type="button" onClick={()=>{audio.current?.pause();setUrl('');setName('');setPosition(0)}} aria-label="Close music player" className="rounded-lg border border-white/10 px-3 py-2 text-xs">×</button>
  </div>
  {!minimized&&<div className="mt-2 flex items-center gap-3"><span className="w-9 text-right text-[10px] text-zinc-500">{Math.floor(position/60)}:{String(Math.floor(position%60)).padStart(2,'0')}</span><input aria-label="Music playback position" type="range" min="0" max={duration||0} step="1" value={Math.min(position,duration||0)} onChange={e=>seek(Number(e.target.value))} className="min-w-0 flex-1 accent-fuchsia-300"/><span className="w-9 text-[10px] text-zinc-500">{Math.floor(duration/60)}:{String(Math.floor(duration%60)).padStart(2,'0')}</span><label className="flex items-center gap-2 text-[10px] text-zinc-400"><span>Vol</span><input aria-label="Music volume" type="range" min="0" max="1" step=".05" value={volume} onChange={e=>setVolume(Number(e.target.value))} className="w-16 accent-fuchsia-300"/></label></div>}
  <input ref={input} type="file" accept="audio/*" className="hidden" onChange={e=>choose(e.target.files?.[0])}/>
 </aside>
}
