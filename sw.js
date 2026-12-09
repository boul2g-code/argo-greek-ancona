const CACHE='argo-shell-v3';
const SHELL=['./','./index.html','./manifest.webmanifest','./argo-icon.svg','./argo-channel-icon.svg'];
const urls=new Set(SHELL.map(file=>new URL(file,self.registration.scope).href));
const tracking=new URL('./ordine-stato.html',self.registration.scope).href;
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('argo-shell-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
function offlineTracking(request){
 const english=/^en(?:\b|-)/i.test(request.headers.get('Accept-Language')||'');
 const lang=english?'en':'it';
 const title=english?'Tracking is offline':'Tracciamento non disponibile offline';
 const help=english?'Reconnect, then retry. The same order link will reopen.':'Riconnettiti e riprova. Si riaprirà lo stesso link dell’ordine.';
 const retry=english?'Retry tracking':'Riprova il tracciamento';
 return new Response(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{font:1rem/1.6 system-ui,sans-serif;margin:12vh auto;padding:0 1rem;max-width:34rem}a{display:inline-block;padding:.75rem 0}</style></head><body><main id="tracking-offline"><h1>${title}</h1><p>${help}</p><a id="retry-tracking" href="">${retry}</a></main></body></html>`,
   {status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(request.mode==='navigate'&&url.origin+url.pathname===tracking){
   // Never cache individual tracking navigations or use the home page in their place.
   event.respondWith(fetch(request).catch(()=>offlineTracking(request)));
   return;
 }
 if(!urls.has(url.href))return;
 event.respondWith(fetch(request).then(response=>{
   if(response.ok){
     const copy=response.clone();
     event.waitUntil(caches.open(CACHE).then(cache=>cache.put(request,copy)).catch(()=>{}));
   }
   return response;
 }).catch(async()=>{
   const cache=await caches.open(CACHE);
   return (await cache.match(request))||Response.error();
 }));
});
