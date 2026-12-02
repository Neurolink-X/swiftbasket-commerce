import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const port=4187,base=`http://127.0.0.1:${port}`;
const server=spawn(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','dev','--config','dist/server/wrangler.json','--local','--persist-to','.wrangler/state','--ip','127.0.0.1','--inspector-port','0','--port',String(port),'--var','COMMERCE_OWNER_EMAIL:local-owner@example.test'],{stdio:['ignore','pipe','pipe']});
let logs='';const ready=new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('Runtime did not become ready. '+logs.slice(-1500))),45000);const collect=b=>{logs+=b.toString();if(logs.includes('Ready on')){clearTimeout(timer);resolve()}};server.stdout.on('data',collect);server.stderr.on('data',collect);server.on('exit',code=>{clearTimeout(timer);reject(Error('Runtime exited '+code+' '+logs.slice(-1500)))})});
const identity={'oai-authenticated-user-id':'http-test-owner','oai-authenticated-user-email':'local-owner@example.test'};
async function api(path,method='GET',body,auth=true){const r=await fetch(base+'/api/'+path,{method,headers:{...(auth?identity:{}),...(body?{'content-type':'application/json',origin:base}:{})},body:body?JSON.stringify(body):undefined});const d=await r.json();assert.equal(r.status,200,JSON.stringify(d));return d}
try{await ready;
 for(const path of ['/','/admin','/seller','/account','/store.js','/store.css']){const r=await fetch(base+path);assert.equal(r.status,200,path);const body=await r.text();assert.ok(body.length>100,path);console.log('HTTP 200',path)}
 assert.equal((await api('health')).database,'connected');assert.equal((await api('me')).user.admin,true);
 await api('admin/seed','POST',{});const products=await api('products');assert.equal(products.total,16);
 const p=products.products.find(p=>p.mode==='shop');await api('cart','PUT',{productId:p.id,quantity:1});assert.equal((await api('cart')).items.length,1);
 const q=await api('checkout/quote','POST',{}),key=crypto.randomUUID();const order=await api('checkout','POST',{idempotencyKey:key,recipient:'Runtime Test',address:'123 Local Test Street',pin:'201301',expectedTotal:q.total});
 assert.ok((await api('orders')).orders.some(o=>o.id===order.id));await api('orders/'+order.id+'/cancel','POST',{});
 const denied=await fetch(base+'/api/admin/dashboard',{headers:{'oai-authenticated-user-id':'http-customer','oai-authenticated-user-email':'customer@example.test'}});assert.equal(denied.status,403);
 console.log('Passed built Worker + local D1: identity, catalogue, cart, quote, checkout, orders, cancellation and admin isolation.');
}finally{server.kill('SIGTERM')}
