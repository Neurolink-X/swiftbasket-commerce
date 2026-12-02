import {themeCss} from './store-theme';
import {categories} from './domain';
import {readPlatform,defaultPlatform,productEnabled,type PlatformSettings} from './platform';
import type {DatabaseBinding} from './database';
import {readSpecs} from './product-specifications';
export const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export const categorySlug=(c:string)=>c.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const categoryPath=(c:string)=>'/category/'+categorySlug(c);
export const productPath=(id:string)=>'/product/'+encodeURIComponent(id);
export const jsonLd=(value:unknown)=>JSON.stringify(value).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026');
export function canonicalOrigin(env:Record<string,string|undefined>=process.env){try{const u=new URL(env.SITE_URL||(env.VERCEL_PROJECT_PRODUCTION_URL?'https://'+env.VERCEL_PROJECT_PRODUCTION_URL:''));return u.protocol==='https:'&&!u.username&&!u.password&&u.pathname==='/'&&!u.search&&!u.hash?u.origin:null}catch{return null}}
export const indexable=(origin:string|null,ready:boolean,env:Record<string,string|undefined>=process.env)=>!!origin&&ready&&(!env.VERCEL_ENV||env.VERCEL_ENV==='production');
export async function seoContext(db?:DatabaseBinding){return {settings:db?await readPlatform(db):defaultPlatform,db,origin:canonicalOrigin()}}
type Context=Awaited<ReturnType<typeof seoContext>>;
const all=async(db:DatabaseBinding,q:string,...a:any[])=>(await db.prepare(q).bind(...a).all()).results||[];
const one=async(db:DatabaseBinding,q:string,...a:any[])=>db.prepare(q).bind(...a).first();
const scope=(s:PlatformSettings)=>({where:"p.sample=0 AND p.status='approved' AND s.sample=0 AND s.status='approved' AND p.category IN ("+s.enabledCategories.map(()=>'?').join(',')+") AND p.mode IN ("+s.shoppingModes.map(()=>'?').join(',')+")",args:[...s.enabledCategories,...s.shoppingModes]});
const cardFields='p.id,p.name,p.category,p.size,p.price,p.stock,p.minimum,p.image,s.name AS shop_name';
const fields='p.id,p.name,p.category,p.description,p.size,p.price,p.stock,p.minimum,p.image,p.gallery,p.specifications,p.mode,s.name AS shop_name,s.pin AS shop_pin';
const money=(n:number)=>'₹'+(n/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const short=(s:string,n:number)=>s.replace(/\s+/g,' ').trim().slice(0,n);
export function headTags(ctx:Context,path:string,title:string,description:string,ready:boolean,image?:string,schema?:unknown){
 const canonical=ctx.origin?ctx.origin+path:null,index=indexable(ctx.origin,ready);
 return '<meta name="robots" content="'+(index?'index,follow':'noindex,follow')+'">'+(canonical?'<link rel="canonical" href="'+esc(canonical)+'">':'')+'<meta property="og:type" content="'+(path.startsWith('/product/')?'product':'website')+'"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:site_name" content="'+esc(ctx.settings.brandName)+'"><meta property="og:locale" content="en_IN">'+(canonical?'<meta property="og:url" content="'+esc(canonical)+'">':'')+(image?'<meta property="og:image" content="'+esc(image)+'">':'')+'<meta name="twitter:card" content="'+(image?'summary_large_image':'summary')+'"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(description)+'">'+(image?'<meta name="twitter:image" content="'+esc(image)+'">':'')+'<link rel="icon" href="/brand-icon.svg">'+(index&&schema?'<script type="application/ld+json">'+jsonLd(schema)+'</script>':'');
}
const links=(s:PlatformSettings)=>s.enabledCategories.map(c=>'<a href="'+categoryPath(c)+'">'+esc(c)+'</a>').join('');
const card=(p:any)=>'<article class="seo-card"><a href="'+productPath(p.id)+'"><img src="'+esc(p.image)+'" alt="'+esc(p.name)+'" width="320" height="240" loading="lazy" decoding="async"><h2>'+esc(p.name)+'</h2></a><p>'+esc(p.size)+' · '+esc(p.shop_name)+'</p><strong>'+money(p.price)+'</strong><small>'+(p.stock>=p.minimum?'In stock':'Unavailable')+'</small></article>';
function page(ctx:Context,path:string,title:string,desc:string,body:string,ready:boolean,image?:string,schema?:unknown,status=200){return new Response('<!doctype html><html lang="en-IN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>'+esc(title)+'</title><meta name="description" content="'+esc(desc)+'">'+headTags(ctx,path,title,desc,ready,image,schema)+'<link rel="stylesheet" href="/store.css"><style>'+themeCss(ctx.settings)+'</style></head><body><header class="seo-header"><a class="logo" href="/">'+esc(ctx.settings.brandName)+'</a><a href="/account">Account</a><a href="/help">Help</a></header><main class="seo-main">'+body+'</main><footer><nav class="seo-links" aria-label="Browse categories">'+links(ctx.settings)+'</nav><a href="/">Storefront</a> · <a href="/help">Shopping help</a> · <a href="/shopping-guide/delivery">Delivery</a> · <a href="/shopping-guide/returns">Returns &amp; refunds</a> · <a href="/shopping-guide/payments">Payments</a> · <a href="/shopping-guide/selling">Selling</a></footer><script defer src="/image-fallback.js"></script></body></html>',{status,headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-robots-tag':indexable(ctx.origin,ready)?'index, follow':'noindex, follow'}})}
function missing(ctx:Context){return page({...ctx,origin:null},'/','Page unavailable','This listing is not currently published.','<h1>Page unavailable</h1><a href="/">Return to storefront</a>',false,undefined,undefined,404)}
const crumbs=(ctx:Context,c:string,p?:any)=>({'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:ctx.settings.brandName,item:ctx.origin+'/'},{'@type':'ListItem',position:2,name:c,item:ctx.origin+categoryPath(c)},...(p?[{'@type':'ListItem',position:3,name:p.name,item:ctx.origin+productPath(p.id)}]:[])]});
export async function homeSeo(ctx:Context,html:string){
 const {settings:s,db}=ctx,filter=scope(s),rows=db?await all(db,'SELECT '+cardFields+' FROM products p JOIN shops s ON s.id=p.shop_id WHERE '+filter.where+' ORDER BY p.created_at DESC,p.id LIMIT 8',...filter.args):[];
 const title=s.brandName+' — '+s.headline,desc=short(s.tagline+' Browse '+s.enabledCategories.join(', ')+'.',160),schema={'@context':'https://schema.org','@type':'WebSite',name:s.brandName,url:ctx.origin+'/'};
 const navigation='<section class="seo-discovery"><h2>Browse '+esc(s.brandName)+'</h2><nav class="seo-links" aria-label="All store categories">'+links(s)+'</nav>'+(rows.length?'<h2>Published merchant products</h2><div class="seo-grid">'+rows.map(card).join('')+'</div>':'')+'</section>';
 return html.replace(/<meta name="description" content="[^"]*">/,()=>'<meta name="description" content="'+esc(desc)+'">').replace('</head>',()=>headTags(ctx,'/',title,desc,rows.length>0,undefined,schema)+'</head>').replace('</main>',()=>navigation+'</main>');
}
export async function categoryPage(ctx:Context,slug:string,rawPage:string|null){
 const c=categories.find(c=>categorySlug(c)===slug);if(!c||!ctx.settings.enabledCategories.includes(c))return missing(ctx);
 const n=rawPage===null?1:Number(rawPage);if(!Number.isSafeInteger(n)||n<1||n>100000)return missing(ctx);
 const {db,settings:s}=ctx,filter=scope(s),perPage=24;
 const count=db?Number((await one(db,'SELECT COUNT(*) AS n FROM products p JOIN shops s ON s.id=p.shop_id WHERE '+filter.where+' AND p.category=?',...filter.args,c)).n):0;
 if(n>Math.max(1,Math.ceil(count/perPage)))return missing(ctx);
 const rows=db?await all(db,'SELECT '+cardFields+' FROM products p JOIN shops s ON s.id=p.shop_id WHERE '+filter.where+' AND p.category=? ORDER BY p.id LIMIT ? OFFSET ?',...filter.args,c,perPage,(n-1)*perPage):[];
 const path=categoryPath(c)+(n>1?'?page='+n:''),title=c+' | '+s.brandName+(n>1?' — Page '+n:''),desc='Explore '+c+' from approved merchants on '+s.brandName+'. View product specifications, current prices and availability.';
 const body='<nav class="seo-crumb"><a href="/">Home</a> / '+esc(c)+'</nav><h1>'+esc(c)+'</h1><p>'+esc(desc)+'</p><p>'+count+' published products · Delivery confirmed at checkout.</p>'+(rows.length?'<div class="seo-grid">'+rows.map(card).join('')+'</div>':'<p>No verified merchant products are published in this category yet.</p>')+'<nav class="seo-links" aria-label="Catalogue pages">'+(n>1?'<a href="'+categoryPath(c)+(n>2?'?page='+(n-1):'')+'">Previous page</a>':'')+(n*perPage<count?'<a href="'+categoryPath(c)+'?page='+(n+1)+'">Next page</a>':'')+'<a href="/?category='+encodeURIComponent(c)+'">Open shopping catalogue</a></nav>';
 return page(ctx,path,title,desc,body,rows.length>0,undefined,{'@context':'https://schema.org','@graph':[{'@type':'CollectionPage',name:title,url:ctx.origin+path},crumbs(ctx,c)]});
}
export async function productPage(ctx:Context,id:string){
 if(!ctx.db||!/^[A-Za-z0-9_-]{1,100}$/.test(id))return missing(ctx);
 const p=await one(ctx.db,'SELECT '+fields+" FROM products p JOIN shops s ON s.id=p.shop_id WHERE p.id=? AND p.sample=0 AND s.sample=0 AND p.status='approved' AND s.status='approved'",id);
 if(!p||!productEnabled(ctx.settings,p))return missing(ctx);
 const path=productPath(p.id),title=short(p.name+' | '+ctx.settings.brandName,100),desc=short(p.description||p.name+' · '+p.size,160),spec=readSpecs(p.specifications);
 let gallery:string[]=[];try{const x=JSON.parse(p.gallery||'[]');if(Array.isArray(x))gallery=x.filter(v=>typeof v==='string').slice(0,4)}catch{}
 const filter=scope(ctx.settings),related=await all(ctx.db,'SELECT '+cardFields+' FROM products p JOIN shops s ON s.id=p.shop_id WHERE '+filter.where+' AND p.category=? AND p.id!=? ORDER BY p.id LIMIT 6',...filter.args,p.category,id);
 const body='<nav class="seo-crumb"><a href="/">Home</a> / <a href="'+categoryPath(p.category)+'">'+esc(p.category)+'</a> / '+esc(p.name)+'</nav><div class="seo-detail"><div><img class="seo-main-photo" src="'+esc(p.image)+'" alt="'+esc(p.name)+'" width="640" height="480" fetchpriority="high" decoding="async"><div class="seo-thumbs">'+gallery.map(i=>'<img src="'+esc(i)+'" alt="'+esc(p.name)+' additional photo" width="120" height="100" loading="lazy">').join('')+'</div></div><div><h1>'+esc(p.name)+'</h1><p>'+esc(p.size)+' · Sold by '+esc(p.shop_name)+'</p><p>'+esc(p.description)+'</p><strong class="seo-price">'+money(p.price)+'</strong><p>'+(p.stock>=p.minimum?'Available':'Currently unavailable')+' · Minimum order '+p.minimum+'</p><p>'+(p.mode==='quick'?'Quick essentials available for seller PIN '+esc(p.shop_pin)+'.':'Delivery and total confirmed at checkout.')+'</p><a class="primary" href="/?product='+encodeURIComponent(id)+'">View product &amp; add to basket</a></div></div>'+(Object.keys(spec).length?'<section><h2>Product specifications</h2><dl class="seo-specs">'+Object.entries(spec).map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></section>':'')+(related.length?'<section><h2>Related products</h2><div class="seo-grid">'+related.map(card).join('')+'</div></section>':'');
 const product:any={'@type':'Product',name:p.name,description:p.description,image:[...new Set([p.image,...gallery])],sku:p.id,url:ctx.origin+path};
 if(ctx.origin&&p.mode==='shop'&&p.minimum===1)product.offers={'@type':'Offer',url:ctx.origin+path,priceCurrency:'INR',price:(p.price/100).toFixed(2),availability:p.stock>=p.minimum?'https://schema.org/InStock':'https://schema.org/OutOfStock',seller:{'@type':'Organization',name:p.shop_name}};
 return page(ctx,path,title,desc,body,true,p.image,{'@context':'https://schema.org','@graph':[product,crumbs(ctx,p.category,p)]});
}
const xml=(s:string,status=200)=>new Response('<?xml version="1.0" encoding="UTF-8"?>'+s,{status,headers:{'content-type':'application/xml; charset=utf-8','cache-control':'no-store'}});
const urlset=(urls:string[])=>xml('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(u=>'<url><loc>'+esc(u)+'</loc></url>').join('')+'</urlset>');
export async function sitemap(ctx:Context,part?:string){
 if(!ctx.db||!indexable(ctx.origin,true))return urlset([]);
 const origin=ctx.origin!,filter=scope(ctx.settings),from=' FROM products p JOIN shops s ON s.id=p.shop_id WHERE '+filter.where;
 if(part==='categories.xml'){const rows=await all(ctx.db,'SELECT DISTINCT p.category'+from,...filter.args);return urlset(rows.length?[origin+'/',...rows.map(r=>origin+categoryPath(r.category))]:[])}
 if(part){const m=/^products-(\d+)\.xml$/.exec(part);if(!m||Number(m[1])<1||Number(m[1])>49999)return xml('<error>Not found</error>',404);const rows=await all(ctx.db,'SELECT p.id'+from+' ORDER BY p.id LIMIT ? OFFSET ?',...filter.args,5000,(Number(m[1])-1)*5000);return rows.length?urlset(rows.map(r=>origin+productPath(r.id))):xml('<error>Not found</error>',404)}
 const count=Number((await one(ctx.db,'SELECT COUNT(*) AS n'+from,...filter.args)).n);if(!count)return urlset([]);
 const parts=['categories.xml',...Array.from({length:Math.min(49999,Math.ceil(count/5000))},(_,i)=>'products-'+(i+1)+'.xml')];
 return xml('<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+parts.map(p=>'<sitemap><loc>'+esc(origin+'/sitemaps/'+p)+'</loc></sitemap>').join('')+'</sitemapindex>');
}
export function robots(ctx:Context){return new Response(indexable(ctx.origin,!!ctx.db)?'User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: '+ctx.origin+'/sitemap.xml\n':'User-agent: *\nDisallow: /\n',{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}})}
