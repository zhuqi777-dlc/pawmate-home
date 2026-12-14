// Generated from a content hash of the files in this app.
const cacheName='pawmate-member-f70d87c5087948',assets=["./","manifest.webmanifest","login.js","app.bin","app192.png","app512.png"];
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(cacheName);
 await cache.addAll(assets.map(p=>new Request(p,{cache:'reload',credentials:'omit',redirect:'error'})));
 await self.skipWaiting()
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('pawmate-member-')&&key!==cacheName)await caches.delete(key);
 await self.clients.claim()
})()));
self.addEventListener('fetch',event=>{
 const req=event.request,url=new URL(req.url);
 if(req.method!=='GET'||url.origin!==self.location.origin)return;
 const home=req.mode==='navigate'&&[new URL('./',self.location).pathname,new URL('index.html',self.location).pathname].includes(url.pathname);
 event.respondWith(caches.open(cacheName).then(async cache=>await cache.match(home?'./':req,{ignoreVary:true})||fetch(req)))
});
