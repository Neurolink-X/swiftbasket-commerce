import {STORE_HTML} from './storefront';
import {activeSectors,industries,type PlatformSettings} from './platform';
import {experienceFor} from './industry-experience';
import {merchandising} from './sector-merchandising';
import {sectorArt} from './sector-art';
const esc=(s:string)=>s.replace(/[&<>"'$]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','$':'&#36;'}[c]!));
const icons:Record<string,string>={'Fashion':'👕','Groceries':'🥑','Dairy & breakfast':'🥛','Snacks & drinks':'🍿','Electronics':'🎧','Mobiles & accessories':'📱','Appliances':'☕','Beauty':'🧴','Home & living':'🏡','Corrugated boxes':'📦','Packaging supplies':'🧰','Disposable plates':'🍽️','Gifts':'🎁','Personalised gifts':'💌','Flowers & occasions':'💐','Jewellery':'💎','Watches & accessories':'⌚','Footwear':'👟','Bags & accessories':'👜','Travel & more':'🎒','Sports & fitness':'🏸','Books & toys':'📚','Stationery & craft':'✏️','Pet supplies':'🐾'};
/** Darken a custom colour until white labels meet WCAG AA contrast. */
export function actionAccent(hex:string){
 const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const luminance=(rgb:number[])=>rgb.reduce((sum,x,i)=>{const s=x/255;return sum+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)},0);
 while(luminance(channels)>(1.05/4.5-.05))for(let i=0;i<3;i++)channels[i]=Math.floor(channels[i]*.9);
 return '#'+channels.map(x=>x.toString(16).padStart(2,'0')).join('');
}
export function platformStorefront(settings:PlatformSettings){
 const brand=esc(settings.brandName),headline=esc(settings.headline),tagline=esc(settings.tagline);
 const experience=experienceFor(settings);
 const single=settings.mode!=='multi',sectors=activeSectors(settings),quick=settings.shoppingModes.includes('quick'),shop=settings.shoppingModes.includes('shop');
 const featured=(settings.mode==='selected'?[...new Set([...sectors.map(k=>industries[k].categories.find(c=>settings.enabledCategories.includes(c))).filter((c):c is string=>!!c),...settings.enabledCategories])]:single?settings.enabledCategories:['Fashion','Electronics','Beauty',...settings.enabledCategories].filter((c,i,a)=>settings.enabledCategories.includes(c)&&a.indexOf(c)===i)).slice(0,3);
 const heroKey=settings.mode==='multi'?'multi':sectors.length===1?sectors[0]:undefined;
 const customHero=heroKey?settings.heroImages?.[heroKey]:undefined;
 const tiles=settings.enabledCategories.slice(0,4).map(c=>'<span>'+esc(icons[c]||'🛍️')+'</span>').join('');
 const collections=featured.map(c=>`<section class="department"><div class="section-head"><div><div class="eyebrow">EXPLORE THE COLLECTION</div><h2>${esc(c)}</h2><p>Browse current products and availability.</p></div><button class="text-button" data-category="${esc(c)}">Browse →</button></div><div class="collection-products" data-collection-products="${esc(c)}"><p>Discover the collection below.</p></div></section>`).join('');
 const guides=`<section class="industry-guide" aria-label="${esc(experience.guideTitle)}"><h2>${esc(experience.guideTitle)}</h2><div class="industry-guide-grid">${experience.guides.map(([title,body])=>`<article><strong>${esc(title)}</strong><p>${esc(body)}</p></article>`).join('')}</div></section>`;
 const links=merchandising(settings).map(t=>`<button class="merch-tile" data-category="${esc(t.category)}"${t.keyword?' data-keyword="'+esc(t.keyword)+'"':''}><span aria-hidden="true">${esc(icons[t.category]||'🛍️')}</span><strong>${esc(t.title)}</strong><small>${esc(t.description)}</small></button>`).join('');
 const merch=`<section class="merchandising"><div class="section-head"><div><span class="eyebrow">FIND YOUR COLLECTION</span><h2>${single?'Explore by product type':'Shop departments'}</h2></div></div><div class="merch-grid">${links}</div></section>`;
 const rail=settings.enabledCategories.map(c=>`<button data-category="${esc(c)}"><span aria-hidden="true">${esc(icons[c]||'🛍️')}</span>${esc(c)}</button>`).join('');
 const hideMode=(html:string,m:string)=>html.replace(new RegExp('(<button[^>]*data-mode="'+m+'"[^>]*)(>)','g'),'$1 hidden$2');
 let html=STORE_HTML.replace(/<title>.*?<\/title>/,`<title>${brand} — ${headline}</title>`)
 .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${tagline}">`)
 .replace(/<meta name="theme-color" content="[^"]*">/,`<meta name="theme-color" content="${settings.accent}">`)
 .replace('<body>',`<body data-store-type="${settings.mode}" data-industry="${single&&sectors.length===1?sectors[0]:settings.mode==='selected'?'selected':'multi'}" data-config-version="${settings.version}" data-layout="${experience.layout}" data-catalogue-title="${esc(experience.catalogue)}">`)
 .replace(/<div class="announcement">[\s\S]*?<\/div>/,`<div class="announcement">${brand} <span>Availability and delivery confirmed at checkout</span></div>`)
 .replace(/<div class="banner-tiles"[\s\S]*?<\/div>/,customHero?'<div class="banner-photo"><img src="'+esc(customHero)+'" alt="'+esc(heroKey==='multi'?settings.brandName:industries[heroKey! as keyof typeof industries].label)+' collection" width="640" height="420" fetchpriority="high" decoding="async"></div>':heroKey&&heroKey!=='multi'?'<div class="sector-art">'+sectorArt(heroKey)+'</div>':'<div class="banner-tiles sector-art" aria-hidden="true">'+tiles+'</div>')
 .replace(/<section class="benefit-strip">[\s\S]*?<\/section>/,'<section class="platform-intro"><strong>Shop with clarity</strong><p>Current stock · Server-checked totals · Available payment methods at checkout</p></section>')
 .replace('<span class="logo-icon">s<span>', '<span class="logo-icon">'+esc(settings.brandName.charAt(0))+'<span>')
 .replace('aria-label="SwiftBasket home"',`aria-label="${brand} home"`)
 .replace('swiftbasket<span class="logo-dot">',`${brand}<span class="logo-dot">`)
 .replace('>swiftbasket.</a>',`>${brand}</a>`)
 .replace('© 2026 SwiftBasket',`© 2026 ${brand}`)
 .replace('About SwiftBasket',`About ${brand}`)
 .replace('For the little things that make your day.',tagline)
 .replace('EVERYDAY SHOPPING, YOUR WAY',esc(experience.eyebrow))
 .replace('Search for milk, headphones, and everything in between',esc(experience.search))
 .replace('Your next favourite is here.',esc(experience.catalogue))
 .replace('id="category-rail" aria-label="Shop departments"></nav>',`id="category-rail" aria-label="Shop departments">${rail}</nav>`)
 .replace('Shopkeeper portal','Seller centre')
 .replace('<a href="https://github.com/Neurolink-X/swiftbasket-commerce" target="_blank" rel="noopener">GitHub</a>','')
 .replace('placeholder="Demo Customer"','placeholder="Full name"')
 .replace('placeholder="Sample address"','placeholder="House, street, locality and city"')
 .replace('placeholder="WELCOME50"','placeholder="Enter a valid coupon"')
 .replace('Cash on delivery for merchant products. Sample products are demo-only.','Sample products are demo-only. Payment options are confirmed at checkout.')
 .replace('</head>','<link rel="icon" href="/brand-icon.svg"></head>')
 .replace('Fresh essentials.<br>More possibilities.',headline)
 .replace('Explore groceries, fashion, electronics and beauty in one basket.',tagline)
 .replace('Search for milk, headphones, and everything in between',single?'Search '+brand:'Search products across departments')
 .replace('What’s on your list?',single?'Explore our collections':'Shop by department')
 .replace('THE GOOD STUFF, ALL TOGETHER',single?'OUR COLLECTIONS':'THE GOOD STUFF, ALL TOGETHER')
 .replace(/<section class="hero">[\s\S]*?<\/section>/,merch+'<section id="launch-offers" class="launch-offers" hidden aria-label="Current offers"></section>')
 .replace(/<section class="promos">[\s\S]*?<\/section>/,'')
 .replace(/<section class="collection-sections"[\s\S]*?<section id="shelves">/,`<section class="collection-sections" aria-label="Shop by department">${collections}</section><section id="shelves">`)
 .replace(/<section class="closing-banner">[\s\S]*?<\/section>/,`<section class="closing-banner"><span>DISCOVER ${brand}</span><h2>${headline}</h2><p>${tagline}</p><div class="closing-mark">${esc(settings.brandName.charAt(0))}.</div></section>`)
 .replace('</head>',`<style>:root{--brand-accent:${actionAccent(settings.accent)};--store-tint:${settings.accent};--green:var(--brand-accent)}</style></head>`);
 if(single||!(quick&&shop)){
  html=html.replace(/<div class="banner-actions">[\s\S]*?<\/div>/,`<div class="banner-actions"><button class="primary" id="shop-now">${esc(experience.cta)} →</button></div>`);
 }
 if(single){
  // The dedicated catalogue is the primary shopping destination, not a marketplace shelf.
  const start=html.indexOf('<section class="collection-sections"'),shelf=html.indexOf('<section id="shelves">'),repeat=html.indexOf('<section class="repeat-section"');
  if(start>=0&&shelf>start&&repeat>shelf){const sections=html.slice(start,shelf);html=html.slice(0,start)+html.slice(shelf,repeat)+guides+sections+html.slice(repeat);}
  html=html.replace('<span>↻</span>Buy again','<span>↻</span>Reorder');
  if(settings.enabledCategories.length===1)html=html.replace('<nav class="category-rail"','<nav class="category-rail" hidden');
  if(!quick)html=html.replace('Quick essentials are shown for the shop’s PIN. Marketplace delivery is confirmed at checkout.','Enter your delivery PIN. Availability and delivery are confirmed at checkout.');
 }else html=html.replace('<section class="collection-sections"',guides+'<section class="collection-sections"');
 if(!quick)html=hideMode(html,'quick');
 if(!shop)html=hideMode(html,'shop');
 if(!(quick&&shop))html=html.replace('<nav class="mode-nav"','<nav class="mode-nav" hidden');
 return html.replace('<script src="/store.js">','<script defer src="/store.js">');
}
