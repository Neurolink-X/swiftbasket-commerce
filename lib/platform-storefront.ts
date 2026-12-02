import {STORE_HTML} from './storefront';
import type {PlatformSettings} from './platform';
const esc=(s:string)=>s.replace(/[&<>"'$]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','$':'&#36;'}[c]!));
export function platformStorefront(settings:PlatformSettings){
 const brand=esc(settings.brandName),headline=esc(settings.headline),tagline=esc(settings.tagline);
 const featured=settings.mode==='multi'?['Fashion','Electronics','Beauty',...settings.enabledCategories].filter((c,i,a)=>settings.enabledCategories.includes(c)&&a.indexOf(c)===i).slice(0,3):settings.enabledCategories.slice(0,3);
 const icons:Record<string,string>={'Fashion':'👕','Groceries':'🥑','Dairy & breakfast':'🥛','Snacks & drinks':'🍿','Electronics':'🎧','Mobiles & accessories':'📱','Appliances':'☕','Beauty':'🧴','Home & living':'🏡','Corrugated boxes':'📦','Packaging supplies':'🧰','Disposable plates':'🍽️'};
 const tiles=settings.enabledCategories.slice(0,4).map(c=>'<span>'+esc(icons[c]||'🛍️')+'</span>').join('');
 const collections=featured.map(c=>`<section class="department"><div class="section-head"><div><div class="eyebrow">EXPLORE THE COLLECTION</div><h2>${esc(c)}</h2><p>Browse current products and availability.</p></div><button class="text-button" data-category="${esc(c)}">Browse →</button></div><div class="collection-products" data-collection-products="${esc(c)}"><p>Loading this collection…</p></div></section>`).join('');
 return STORE_HTML.replace(/<title>.*?<\/title>/,`<title>${brand} — ${headline}</title>`)
 .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${tagline}">`)
 .replace(/<meta name="theme-color" content="[^"]*">/,`<meta name="theme-color" content="${settings.accent}">`)
 .replace(/<div class="banner-tiles"[\s\S]*?<\/div>/,'<div class="banner-tiles" aria-hidden="true">'+tiles+'</div>')
 .replace(/<section class="benefit-strip">[\s\S]*?<\/section>/,'<section class="platform-intro"><strong>'+brand+'</strong><p>'+tagline+'</p><small>Current stock · Server-checked totals · COD and manually verified UPI</small></section>')
 .replace('<span class="logo-icon">s<span>', '<span class="logo-icon">'+esc(settings.brandName.charAt(0))+'<span>')
 .replace('<div class="closing-mark">s.</div>', '<div class="closing-mark">'+esc(settings.brandName.charAt(0))+'.</div>')
 .replace('aria-label="SwiftBasket home"',`aria-label="${brand} home"`)
 .replace('swiftbasket<span class="logo-dot">',`${brand}<span class="logo-dot">`)
 .replace('>swiftbasket.</a>',`>${brand}</a>`)
 .replace('© 2026 SwiftBasket',`© 2026 ${brand}`)
 .replace('Fresh essentials.<br>More possibilities.',headline)
 .replace('Explore groceries, fashion, electronics and beauty in one basket.',tagline)
 .replace(/<section class="hero">[\s\S]*?<\/section>/,'')
 .replace(/<section class="promos">[\s\S]*?<\/section>/,`<section class="platform-intro"><strong>${settings.mode==='single'?'A dedicated '+esc(settings.industry)+' store':'Your marketplace, all together'}</strong><p>${tagline}</p></section>`)
 .replace(/<section class="collection-sections"[\s\S]*?<section id="shelves">/,`<section class="collection-sections" aria-label="Shop by department">${collections}</section><section id="shelves">`)
 .replace('Fresh groceries for right now. Great finds for what’s next.',tagline)
 .replace('</head>',`<style>:root{--brand-accent:${settings.accent}}</style></head>`);
}
