'use strict';
// Narrow registration scope: /r05-production.html, NOT the origin root.
// Never save app HTML, workbook data, cookies, OAuth, query URLs, or opaque responses.
const RELEASE = 'r05.4-v1';
const CACHE_PREFIX = 'homeroom-journey:production-brand-only:';
const STORE = CACHE_PREFIX + RELEASE;
const ENTRY = '/r05-production.html';
const ASSETS = new Set(['/r054-brand/logo.svg','/r054-brand/favicon.ico','/r054-brand/apple-touch-icon.png','/r054-brand/icon-192.png','/r054-brand/icon-512.png','/r054-brand/icon-512-maskable.png']);
const OFFLINE = '<!doctype html><html lang="zh-Hans"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#ffffff"><title>班导师之旅 · 离线</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;color:#211f1a;background:white;font:17px/1.6 system-ui,sans-serif;padding:max(24px,env(safe-area-inset-top)) max(24px,env(safe-area-inset-right)) max(24px,env(safe-area-inset-bottom)) max(24px,env(safe-area-inset-left))}main{max-width:28rem}h1{font-size:1.6rem;margin:1rem 0 .3rem}p{margin:0 0 1.4rem}button{font:inherit;border:0;cursor:pointer;display:inline-block;padding:10px 18px;min-height:44px;background:#26221e;color:white;border-radius:5px;text-decoration:none}</style><main><h1>目前离线</h1><p>无法读取最新班务。连上网络后再打开工作台。</p><form method="get" action="/r05-production.html"><button type="submit">重新连接</button></form></main></html>';
async function fetchBrand(path){
  const r=await fetch(new Request(new URL(path,self.location.origin),{cache:'reload',credentials:'omit',mode:'same-origin',redirect:'error',referrerPolicy:'no-referrer'}));
  if(!r.ok || r.type!=='basic' || !(r.headers.get('content-type')||'').toLowerCase().startsWith('image/')) throw Error('Brand asset unavailable');
  return r;
}
self.addEventListener('install',evt=>{
  evt.waitUntil((async()=>{const c=await caches.open(STORE);await Promise.all([...ASSETS].map(async path=>{const response=await fetchBrand(path);await c.put(path,response)}));await self.skipWaiting()})());
});
self.addEventListener('activate',evt=>{
  evt.waitUntil((async()=>{for(const key of await caches.keys()) if(key.startsWith(CACHE_PREFIX)&&key!==STORE) await caches.delete(key);await self.clients.claim()})());
});
self.addEventListener('fetch',evt=>{
  const req=evt.request,url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||url.search||req.headers.has('Authorization')||req.headers.has('Range')) return;
  if(req.mode==='navigate' && url.pathname===ENTRY){
    // Fresh HTML even after an update; never persist it. Leave HTTP error status visible.
    evt.respondWith(fetch(req,{cache:'no-store'}).catch(()=>new Response(OFFLINE,{status:503,headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'"}})));
  } else if(ASSETS.has(url.pathname)){
    // Brand paths are release-versioned. Fresh release precaches new bytes at install.
    evt.respondWith(caches.open(STORE).then(async c=>(await c.match(url.pathname))||fetchBrand(url.pathname)));
  }
});
