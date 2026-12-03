'use client'

import {useEffect,useRef,useState,useTransition} from 'react'
import {createClient} from '@/lib/supabase/client'
import {messageAction,deleteMessageAction} from '@/app/social/actions'

type Message={id:string;sender_id:string;recipient_id:string;body:string;created_at:string}
const kenyaTime=new Intl.DateTimeFormat('en-KE',{timeZone:'Africa/Nairobi',hour:'2-digit',minute:'2-digit',day:'numeric',month:'short',hour12:true})

export default function ChatConversation({uid,recipientId,initialMessages}:{uid:string;recipientId:string;initialMessages:Message[]}){
 const [messages,setMessages]=useState<Message[]>(initialMessages)
 const [body,setBody]=useState('')
 const [error,setError]=useState('')
 const [connection,setConnection]=useState('Connecting…')
 const [pending,startTransition]=useTransition()
 const bottom=useRef<HTMLDivElement>(null)
 const supabase=useRef(createClient())
 useEffect(()=>{bottom.current?.scrollIntoView({behavior:'smooth'})},[messages])
 useEffect(()=>{
  let active=true
  const channel=supabase.current.channel('dm-'+[uid,recipientId].sort().join('-'))
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'direct_messages'},payload=>{
    const m=payload.new as Message
    if(!((m.sender_id===uid&&m.recipient_id===recipientId)||(m.sender_id===recipientId&&m.recipient_id===uid)))return
    setMessages(current=>current.some(x=>x.id===m.id)?current:[...current,m].sort((x,y)=>Date.parse(x.created_at)-Date.parse(y.created_at)))
   })
   .on('postgres_changes',{event:'DELETE',schema:'public',table:'direct_messages'},payload=>{
    const old=payload.old as Partial<Message>
    if(old.id)setMessages(current=>current.filter(m=>m.id!==old.id))
   })
   .subscribe(async status=>{
    if(!active)return
    setConnection(status==='SUBSCRIBED'?'Live':status==='CHANNEL_ERROR'||status==='TIMED_OUT'?'Reconnecting…':'Connecting…')
    if(status==='SUBSCRIBED'){
     const{data}=await (supabase.current as any).from('direct_messages').select('id,sender_id,recipient_id,body,created_at').or('and(sender_id.eq.'+uid+',recipient_id.eq.'+recipientId+'),and(sender_id.eq.'+recipientId+',recipient_id.eq.'+uid+')').order('created_at',{ascending:true}).limit(300)
     if(active&&data)setMessages(current=>{const byId=new Map(current.map(m=>[m.id,m]));for(const m of data as unknown as Message[])byId.set(m.id,m);return [...byId.values()].sort((x,y)=>Date.parse(x.created_at)-Date.parse(y.created_at))})
    }
   })
  return()=>{active=false;void supabase.current.removeChannel(channel)}
 },[uid,recipientId])
 function send(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const text=body.trim();if(!text||pending)return;setError('');setBody('');const fd=new FormData();fd.set('recipient_id',recipientId);fd.set('body',text);startTransition(async()=>{const result=await messageAction(fd);if(!result?.ok){setBody(text);setError(result?.error||'Message could not be sent.');return}const m=result.message as Message;setMessages(current=>current.some(x=>x.id===m.id)?current:[...current,m].sort((x,y)=>Date.parse(x.created_at)-Date.parse(y.created_at)))})}
 return <>
  <div className="mb-2 flex items-center justify-end gap-2 text-[11px] text-zinc-500"><span className={'h-2 w-2 rounded-full '+(connection==='Live'?'bg-lime-400':'bg-amber-400')}/>{connection} · Kenya time (EAT)</div>
  <section className="flex-1 space-y-3 py-5">
   {messages.map(m=><div key={m.id} className={'flex '+(m.sender_id===uid?'justify-end':'justify-start')}><div className={'max-w-[85%] rounded-2xl px-4 py-3 '+(m.sender_id===uid?'bg-lime-300 text-black':'glass text-white')}><p className="whitespace-pre-wrap break-words">{m.body}</p><time className={'mt-2 block text-[10px] '+(m.sender_id===uid?'text-black/60':'text-zinc-500')} dateTime={m.created_at}>{kenyaTime.format(new Date(m.created_at))} EAT</time>{m.sender_id===uid&&<form action={deleteMessageAction} className="mt-2 text-right"><input type="hidden" name="message_id" value={m.id}/><input type="hidden" name="recipient_id" value={recipientId}/><button className="text-[10px] underline opacity-60 hover:opacity-100">Delete message</button></form>}</div></div>)}
   {!messages.length&&<p className="py-16 text-center text-zinc-500">Say hello and start your conversation.</p>}
   <div ref={bottom}/>
  </section>
  <form onSubmit={send} className="sticky bottom-0 flex gap-2 border-t border-white/10 bg-[#08090d] py-4"><input value={body} onChange={e=>setBody(e.target.value)} maxLength={4000} placeholder="Write a message…" className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-lime-300"/><button disabled={pending||!body.trim()} className="rounded-xl bg-lime-300 px-5 py-3 font-bold text-black disabled:opacity-50">{pending?'Sending…':'Send'}</button></form>
  {error&&<p role="alert" className="pb-2 text-sm text-red-300">{error}</p>}
 </>
}
