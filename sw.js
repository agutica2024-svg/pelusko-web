/* Pelusko · app instalable. Red primero; si no hay conexión, se muestra lo último guardado. */
const CACHE='pelusko-v57';
const BASE=['/','/tienda/','/css/pelusko.css?v=55','/js/carrito.js?v=55','/js/pelusko.js','/icon-192.png','/favicon.svg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE).catch(()=>{})));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);if(u.origin!==location.origin)return; /* pagos, Supabase, Google, Meta: siempre directo */
  e.respondWith(fetch(r).then(res=>{if(res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp))}return res})
    .catch(()=>caches.match(r).then(m=>m||caches.match('/'))));
});
