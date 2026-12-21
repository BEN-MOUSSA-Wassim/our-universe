// Never cache personal data in the service worker. Remote authenticated sessions stay network-only.
const CACHE = 'our-shell-winter-2027-1'
const local = ['localhost', '127.0.0.1'].includes(self.location.hostname)
self.addEventListener('install', event => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('our-shell-')&&key!==CACHE)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url)
 if (!local || url.origin!==self.location.origin || event.request.method!=='GET' || !(/^\/(assets\/|winter-(2027|portrait)\.webp$|world\.json$|icon-)/.test(url.pathname)))return
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE)
  const hit=await cache.match(event.request)
  if(hit)return hit
  const res=await fetch(event.request)
  if(res.ok&&res.status===200)await cache.put(event.request,res.clone())
  return res
 })())
})
