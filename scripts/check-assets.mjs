import {statSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
// Uncompressed source budgets. Actual transfer size and device timing are separate metrics.
const budgets={'public/store.js':60*1024,'public/store.css':60*1024,'public/store-motion.js':5*1024,'public/store-navigation.css':7*1024,'public/store-refinements.css':5*1024,'public/store-prefetch.js':2*1024,'public/store-route.js':5*1024,'lib/motion-icons.ts':8*1024,'app/globals.css':35*1024};
for(const [path,limit] of Object.entries(budgets)){const bytes=statSync(path).size;assert.ok(bytes<=limit,path+' exceeds '+limit+' bytes: '+bytes);console.log('Asset budget PASS',path,bytes,'/',limit)}
const motion=readFileSync('public/store-motion.js','utf8');assert.ok(!motion.includes('fetch('),'Motion runtime must not fetch JSON packs');
const m=motion.match(/const profiles=(\[.*?\]),keys=(\{.*?\});/);assert.ok(m,'Compiled Lottie transforms missing');const profiles=JSON.parse(m[1]),keys=JSON.parse(m[2]);const docs={...JSON.parse(readFileSync('public/motion/sectors.json','utf8')),...JSON.parse(readFileSync('public/motion/services.json','utf8'))};for(const [key,d] of Object.entries(docs)){const k=d.layers[0].ks,expected=k.p.k.map((v,i)=>[v.s[0]-24,v.s[1]-24,k.s.k[i].s[0]/100,k.r.k[i].s[0]]);assert.deepEqual(profiles[keys[key]],expected,key+' transform drift')}
