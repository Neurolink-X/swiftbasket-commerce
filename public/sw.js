'use strict';
// No cached accounts, checkout, API responses, personal information or inventory.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==self.location.origin||e.request.mode!=='navigate'||!(/^\/$|^\/shop\/(category|sector|mode)\/[a-z0-9-]+$|^\/departments$/.test(u.pathname)))return;e.respondWith(fetch(e.request).catch(()=>new Response('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connection unavailable</title><body style="font:16px system-ui;padding:24px"><h1>You are offline</h1><p>Reconnect to check current products, prices and delivery. No order has been submitted.</p><a href="/">Try again</a></body></html>',{status:503,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}})))});
