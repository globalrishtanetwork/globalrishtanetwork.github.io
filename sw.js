const CACHE='global-rishta-network-v2';
self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(['./manifest.json','./images/banner-1.jpg'])).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(
    caches.keys()
      .then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  const isHTML=req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('.html');
  const isImage=req.destination==='image'||/\.(jpg|jpeg|png|gif|webp|svg|ico)$/i.test(url.pathname);
  if(isHTML){
    /* Network-first for HTML/index so updates show immediately */
    e.respondWith(
      fetch(req).then(res=>{
        const copy=res.clone();
        caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});
        return res;
      }).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html')))
    );
    return;
  }
  if(isImage){
    /* Cache-first only for images */
    e.respondWith(
      caches.match(req).then(r=>r||fetch(req).then(res=>{
        const copy=res.clone();
        caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});
        return res;
      }))
    );
    return;
  }
  /* Everything else: network-first, fall back to cache */
  e.respondWith(
    fetch(req).then(res=>{
      const copy=res.clone();
      caches.open(CACHE).then(c=>c.put(req,copy)).catch(()=>{});
      return res;
    }).catch(()=>caches.match(req))
  );
});
