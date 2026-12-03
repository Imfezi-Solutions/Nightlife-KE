const CACHE_NAME='nightlife-ke-offline-v1'
const OFFLINE_URL='/offline'
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.add(OFFLINE_URL)).then(()=>self.skipWaiting()))})
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))})
self.addEventListener('fetch',event=>{const request=event.request;if(request.method!=='GET'||request.mode!=='navigate')return;const url=new URL(request.url);if(url.origin!==self.location.origin)return;event.respondWith(fetch(request).catch(async()=>{const cache=await caches.open(CACHE_NAME);return(await cache.match(OFFLINE_URL))||Response.error()}))})
self.addEventListener('push',event=>{
 let payload={}
 try{payload=event.data?event.data.json():{}}catch{payload={body:event.data?.text()||'You have a new Nightlife KE notification.'}}
 const title=typeof payload.title==='string'?payload.title:'Nightlife KE'
 const options={body:typeof payload.body==='string'?payload.body:'You have a new notification.',icon:'/icons/nightlife-ke.svg',badge:'/icons/nightlife-ke-badge.svg',image:'/icons/nightlife-ke.svg',tag:typeof payload.tag==='string'?payload.tag:'nightlife-message',data:{url:typeof payload.url==='string'?payload.url:'/notifications'},renotify:false}
 event.waitUntil(self.registration.showNotification(title,options))
})
self.addEventListener('notificationclick',event=>{
 event.notification.close()
 const target=new URL(typeof event.notification.data?.url==='string'?event.notification.data.url:'/notifications',self.location.origin).href
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(clients=>{
  for(const client of clients){if(new URL(client.url).origin===self.location.origin){client.navigate(target);return client.focus()}}
  return self.clients.openWindow(target)
 }))
})