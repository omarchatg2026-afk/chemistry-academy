const CACHE='academy-v46-6';const CORE=['./','./index.html','./app.js?v=51','./design.css?v=51','./manifest.json','./notes.js?v=51','./cloud-config.js?v=51','./art/3d/welcome-avatar.webp?v=8','./art/3d/icons-transparent.webp?v=7',"./art/3d/hero.webp?v=7","./art/3d/focus.webp?v=7","./art/3d/achievements.webp?v=7","./art/3d/library.webp?v=7","./art/3d/questions.webp?v=7","./art/3d/planner.webp?v=7","./art/3d/reports.webp?v=7","./art/3d/exam.webp?v=7","./art/3d/coach.webp?v=7","./art/3d/icon0.webp?v=7","./art/3d/icon1.webp?v=7","./art/3d/icon2.webp?v=7","./art/3d/icon3.webp?v=7","./art/3d/icon4.webp?v=7","./art/3d/icon5.webp?v=7","./art/3d/icon6.webp?v=7","./art/3d/icon7.webp?v=7","./art/3d/icon8.webp?v=7","./art/3d/icon9.webp?v=7","./art/3d/icon10.webp?v=7","./art/3d/icon11.webp?v=7","./art/3d/icon12.webp?v=7","./art/3d/icon13.webp?v=7","./art/3d/icon14.webp?v=7","./art/3d/icon15.webp?v=7","./art/3d/professor.webp?v=7","./academy-client.js?v=51","./question-bank.js?v=51","./student-entry.js?v=51","./accounts.html"];
const SDK='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4';
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll(CORE);
  try { await cache.add(new Request(SDK,{mode:'cors'})); } catch {}
  await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(key=>key!==CACHE&&(/^(academy-demo-|academy-v46-)/).test(key)).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request, url=new URL(request.url);
  if(request.method!=='GET'||(url.origin!==self.location.origin&&url.href!==SDK))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const match=await cache.match(request);
    if(match&&request.mode!=='navigate')return match;
    try {
      const response=await fetch(request);
      if(response.ok) await cache.put(request,response.clone()).catch(()=>{});
      return response;
    } catch {
      if(match)return match;
      if(request.mode==='navigate'){
        const page=url.pathname.endsWith('/accounts.html')?'./accounts.html':'./index.html';
        return (await cache.match(page))||Response.error();
      }
      return Response.error();
    }
  })());
});
