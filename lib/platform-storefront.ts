import {bookMarketLinks} from './book-market';
import {motionIcon,motionKey} from './motion-icons';
import {STORE_HTML} from './storefront';
import {activeSectors,industries,sectorGroups,fairCategories,type PlatformSettings} from './platform';
import {experienceFor} from './industry-experience';
import {merchandising} from './sector-merchandising';
import {homeHero,departmentVisual,shoppingActivities,campaignShelf,promotionWidgets} from './home-merchandising';
import {storeFooter} from './store-footer';
import {brandMark} from './brand-mark';
import {catalogueSchema} from './product-specifications';
const esc=(s:string)=>s.replace(/[&<>"'$]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','$':'&#36;'}[c]!));

import {currentTheme,themeCss} from './store-theme';
export {actionAccent} from './store-theme';
export function platformStorefront(settings:PlatformSettings){
 const theme=currentTheme(settings);
 const brand=esc(settings.brandName),headline=esc(settings.headline),tagline=esc(settings.tagline);
 const experience=experienceFor(settings);
 const single=settings.mode!=='multi',sectors=activeSectors(settings),quick=settings.shoppingModes.includes('quick'),shop=settings.shoppingModes.includes('shop');
 const featured=settings.mode==='selected'?fairCategories(settings,Math.min(6,settings.enabledCategories.length)):single?settings.enabledCategories.slice(0,6):['Fashion','Electronics','Beauty',...settings.enabledCategories].filter((c,i,a)=>settings.enabledCategories.includes(c)&&a.indexOf(c)===i).slice(0,3);
 const hero=homeHero(settings);
 const groups=sectorGroups(settings),sectorNav=groups.length>1?'<section class="sector-directory" aria-label="Shop by sector"><div class="section-head"><div><h2>Shop by sector</h2><p>Browse a department or shop everything in one basket.</p></div></div><div class="sector-directory-grid"><button type="button" data-sector="all" aria-pressed="true">'+motionIcon('all','tile',false)+'<strong>All sectors</strong></button>'+groups.map(g=>'<button type="button" data-sector="'+esc(g.key)+'" aria-pressed="false">'+motionIcon(motionKey(g.categories[0]),'tile',false)+'<strong>'+esc(g.label)+'</strong><small>'+g.categories.length+' collections</small></button>').join('')+'</div></section>':'';
 const boxLinks=settings.enabledCategories.includes('Corrugated boxes')?'<section class="book-links"><a href="/box-studio">Design a box &amp; request quotes</a><a href="/shop/category/corrugated-boxes">Browse cartons</a><a href="/shopping-guide/corrugated-boxes">Box buying guide</a><a href="/account/rfqs">My quotations</a></section>':'';
 const bookLinks=settings.enabledCategories.includes('Books')?bookMarketLinks(settings):'';
 const collections=featured.map(c=>`<section class="department"><div class="section-head"><div><div class="eyebrow">EXPLORE THE COLLECTION</div><h2>${esc(c)}</h2><p>Browse current products and availability.</p></div><button class="text-button" data-category="${esc(c)}">Browse →</button></div><div class="collection-products" data-collection-products="${esc(c)}"><p>Discover the collection below.</p></div></section>`).join('');
 const guides=`<section class="industry-guide" aria-label="${esc(experience.guideTitle)}"><h2>${esc(experience.guideTitle)}</h2><div class="industry-guide-grid">${experience.guides.map(([title,body])=>`<article><strong>${esc(title)}</strong><p>${esc(body)}</p></article>`).join('')}</div></section>`;
 const links=merchandising(settings).map(t=>`<button class="merch-tile" data-category="${esc(t.category)}"${t.keyword?' data-keyword="'+esc(t.keyword)+'"':''}${t.genre?' data-book-genre="'+esc(t.genre)+'"':''}${t.ply?' data-box-ply="'+esc(t.ply)+'"':''}>${t.genre?motionIcon('bookstore','tile',false):departmentVisual(t.category,settings)}<strong>${esc(t.title)}</strong><small>${esc(t.description)}</small></button>`).join('');
 const merch=`<section class="merchandising"><div class="section-head"><div><span class="eyebrow">FIND YOUR COLLECTION</span><h2>${settings.enabledCategories.length===1&&settings.enabledCategories[0]==='Books'?'Explore by genre':single?'Explore by product type':'Shop departments'}</h2></div></div><div class="merch-grid">${links}</div></section>`;
 const rail=['All',...settings.enabledCategories].map(c=>`<button data-category="${esc(c)}" class="${c==='All'?'active':''}" aria-pressed="${c==='All'}">${motionIcon(motionKey(c),'sector',false)}${esc(c==='All'?(single?'All products':'For you'):c)}</button>`).join('');
 const categoryTiles=settings.enabledCategories.map(c=>`<a class="category department-tile" href="/shop/category/${c.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}" data-category="${esc(c)}">${departmentVisual(c,settings)}<strong>${esc(c)}</strong></a>`).join('');
 const heroMotion=motionIcon(settings.enabledCategories.length===1||single&&sectors.length===1?motionKey(settings.enabledCategories[0]):'discover','hero');
 const hideMode=(html:string,m:string)=>html.replace(new RegExp('(<button[^>]*data-mode="'+m+'"[^>]*)(>)','g'),'$1 hidden$2');
 let html=STORE_HTML.replace(/<title>.*?<\/title>/,`<title>${brand} — ${headline}</title>`)
 .replace(/<meta name="description" content="[^"]*">/,`<meta name="description" content="${tagline}">`)
 .replace(/<meta name="theme-color" content="[^"]*">/,`<meta name="theme-color" content="${theme}">`)
 .replace('<body>',`<body data-store-type="${settings.mode}" data-industry="${single&&sectors.length===1?sectors[0]:settings.mode==='selected'?'selected':'multi'}" data-config-version="${settings.version}" data-theme-color="${theme}" data-theme-style="${settings.theme?.style||'auto'}" data-motion="${settings.promotions?.motion===false?"off":"on"}" data-layout="${experience.layout}" data-catalogue-title="${esc(experience.catalogue)}">`)
 .replace(/<div class="announcement">[\s\S]*?<\/div>/,`<div class="announcement">${brand} <span>Availability and delivery confirmed at checkout</span></div>`)
 .replace(/<div class="banner-tiles"[\s\S]*?<\/div>/,()=>hero.replaceAll('href="/category/','href="/shop/category/'))
 .replace(/<section class="benefit-strip">[\s\S]*?<\/section>/,'<section class="platform-intro"><strong>Shop with clarity</strong><p>Current stock · Server-checked totals · Available payment methods at checkout</p><a class="filter real-catalogue-link" href="/shop/mode/all?real=1">Shop real merchant products →</a></section>')
 .replaceAll('href="./"','href="/"')
 .replace(/<span class="logo-icon">[\s\S]*?<\/span><\/span>/,()=>brandMark(settings,true))
 .replace('aria-label="SwiftBasket home"',`aria-label="${brand} home"`)
 .replace('swiftbasket<span class="logo-dot">',`${brand}<span class="logo-dot">`)
 .replace('>swiftbasket.</a>',`>${brand}</a>`)
 .replace('© 2026 SwiftBasket',`© 2026 ${brand}`)
 .replace('About SwiftBasket',`About ${brand}`)
 .replace('For the little things that make your day.',tagline)
 .replace('EVERYDAY SHOPPING, YOUR WAY',()=>heroMotion+esc(experience.eyebrow))
 .replace('Search for milk, headphones, and everything in between',esc(settings.mode==='multi'?'Search products & categories':experience.search))
 .replace('aria-label="Search products"','aria-label="Search products" maxlength="100" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="search-suggestions"')
 .replace('Your next favourite is here.',esc(experience.catalogue))
 .replace('<kbd>/</kbd></label>','</label><div class="search-actions"><button type="button" id="voice-search" aria-label="Voice search"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/></svg></button><button type="button" id="barcode-search" aria-label="Find by internal SKU"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 4h4M3 4v4m18-4h-4m4 0v4M3 20h4m-4 0v-4m18 4h-4m4 0v-4M7 8v8m3-8v8m4-8v8m3-8v8"/></svg></button></div>')
 .replace('<dialog id="info-dialog">','<dialog id="compare-dialog"><button class="close" data-close aria-label="Close comparison">×</button><div id="compare-content"></div></dialog><dialog id="barcode-dialog"><button class="close" data-close aria-label="Close barcode search">×</button><h2>Find by SKU or ISBN</h2><p>Enter the internal SB- code or, when Books is enabled, a book ISBN. Use a supported scanner if available.</p><form id="barcode-form"><label>Internal SKU / ISBN<input name="code" maxlength="64" required placeholder="SB-..." autocomplete="off"></label><button class="primary" type="submit">Find product</button></form><button class="filter" type="button" id="scan-barcode" hidden>Scan with camera</button><video id="barcode-camera" playsinline muted hidden></video><p id="barcode-status" role="status"></p></dialog><dialog id="info-dialog">')
 .replace('<div id="toast"','<button class="compare-launch" id="compare-launch" hidden>Compare (0)</button><div id="toast"')
 .replace('id="category-rail" aria-label="Shop departments"></nav>',()=>`id="category-rail" aria-label="Shop departments">${rail}</nav>`)
 .replace('id="categories"></div>',()=>`id="categories">${categoryTiles}</div>`)
 .replace('<div id="info-content"></div>',()=>'<div id="info-content"></div><template id="order-motion-template">'+motionIcon('success','success')+'</template>')
 .replace('Shopkeeper portal','Seller centre')
 .replace('<a href="/help">Help assistant & support</a>','<a href="/help">Help assistant & support</a><a href="/shopping-guide/delivery">Delivery</a><a href="/shopping-guide/returns">Returns & refunds</a><a href="/shopping-guide/payments">Payment help</a><a href="/shopping-guide/selling">Sell with us</a>')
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
 .replace(/<section class="hero">[\s\S]*?<\/section>/,campaignShelf(settings)+sectorNav+promotionWidgets(settings)+'<section id="cart-reminder" class="cart-reminder" hidden aria-label="Saved basket"></section><section id="recently-viewed" class="recently-viewed department" hidden><div class="section-head"><div><h2>Still looking for these?</h2><p>Recently viewed on this device</p></div><button class="text-button" data-clear-recent>Clear history</button></div><div class="collection-products"></div></section>' +merch+bookLinks+boxLinks+'<section id="vendor-discovery" class="department" hidden><div class="section-head"><div><h2>Shop by seller</h2><p>Approved merchants in your active store.</p></div><button class="filter" id="vendor-next" hidden>More sellers</button></div><div class="vendor-grid"></div></section><section id="product-clips" class="department" data-configured="'+(settings.clips?.length||0)+'" hidden><div class="section-head"><div><h2>Watch & shop</h2><p>Product demonstrations from the store. Tap to play.</p></div></div><div class="clip-grid"></div></section>'+shoppingActivities(settings)+'<section class="shop-budget" aria-label="Shop within your budget"><h2>Find something in your budget</h2><button type="button" class="primary" data-open-plan>Plan my shopping list</button><p>Set a maximum item price. Final basket totals and delivery are checked at checkout.</p><div><button class="filter" data-budget="199">Under ₹200</button><button class="filter" data-budget="499">Under ₹500</button><button class="filter" data-budget="999">Under ₹1,000</button><button class="filter" data-budget="0">Any price</button></div></section>')
 .replace(/<section class="promos">[\s\S]*?<\/section>/,'')
 .replace(/<section class="collection-sections"[\s\S]*?<section id="shelves">/,`<section class="collection-sections" aria-label="Shop by department">${collections}</section><section id="shelves">`)
 .replace(/<section class="closing-banner">[\s\S]*?<\/section>/,`<section class="closing-banner"><span>DISCOVER ${brand}</span><h2>${headline}</h2><p>${tagline}</p><div class="closing-mark">${esc(settings.brandName.charAt(0))}.</div></section>`)
 .replace('</head>',`<link rel="stylesheet" href="/store-navigation.css"><link rel="stylesheet" href="/store-refinements.css"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/pwa-icon/192.png"><meta name="apple-mobile-web-app-capable" content="yes"><link rel="stylesheet" href="/store-extras.css"><link rel="stylesheet" href="/store-search.css"><link rel="stylesheet" href="/store-compact.css"><link rel="stylesheet" href="/store-loading.css"><link rel="stylesheet" href="/store-loading-feedback.css"><link rel="stylesheet" href="/interaction-focus.css"><link rel="stylesheet" href="/store-cart.css"><link rel="stylesheet" href="/store-retail.css"><style>${themeCss(settings)}</style></head>`)
 .replace(/<footer>[\s\S]*?<\/footer>/,()=>storeFooter(settings)+"<dialog id=\"shopping-plan\" aria-labelledby=\"plan-title\"><button type=\"button\" class=\"close\" data-close-plan aria-label=\"Close shopping planner\">×</button><h2 id=\"plan-title\">Shop by your list</h2><p>Enter what you need, not just what is on sale. We find eligible merchant products and estimate the cost of one selling unit per line.</p><form id=\"plan-form\"><label>Shopping list (up to 8 items, one per line)<textarea name=\"items\" rows=\"5\" maxlength=\"560\" required placeholder=\"Rice 1 kg&#10;Cotton shirt&#10;Notebook\"></textarea></label><label>Total item budget (₹, optional)<input type=\"number\" name=\"budget\" min=\"1\" max=\"1000000\" step=\".01\" inputmode=\"decimal\" placeholder=\"1000\"></label><label>Delivery PIN (optional)<input name=\"pin\" pattern=\"[1-9][0-9]{5}\" maxlength=\"6\" inputmode=\"numeric\" autocomplete=\"postal-code\"></label><div class=\"plan-actions\"><button type=\"submit\" class=\"primary\">Find my products</button><button type=\"button\" class=\"filter\" data-clear-plan>Clear list</button></div></form><p id=\"plan-status\" role=\"status\" aria-live=\"polite\"></p><div id=\"plan-results\"></div><div class=\"plan-actions\"><button type=\"button\" class=\"filter\" data-copy-plan hidden>Copy missing items</button></div><p class=\"plan-note\">Saved on this device only. No automatic orders. Samples are excluded, and delivery fees, final prices and stock are confirmed at checkout.</p></dialog>")
 .replace('<button class="text-button" id="all-categories">Browse everything ＋</button>','<a class="text-button" id="all-categories" href="/departments">View all departments →</a>')
 .replace('<a href="/account?tab=orders"><span>▤</span>Orders</a>','<a href="/account"><span>♙</span>Account</a>')
 .replaceAll('href="/account?tab=addresses"','href="/account/addresses"');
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
 html=html.replace('<div class="products" id="products"></div>','<div class="products" id="products" aria-busy="true">'+Array.from({length:4},()=>'<article class="sb-skeleton-card" aria-hidden="true"><span class="sb-placeholder sb-skeleton-photo"></span><span class="sb-placeholder sb-line"></span><span class="sb-placeholder sb-line sb-short"></span><span class="sb-placeholder sb-line sb-price"></span></article>').join('')+'</div>');
 const schema=JSON.stringify(catalogueSchema(settings.enabledCategories,settings.shoppingModes)).replace(/</g,'\\u003c');
 return html.replace('<script src="/store.js"></script>',()=>'<script type="application/json" id="catalogue-schema">'+schema+'</script>'+'<script defer src="/store-loading.js"></script><script defer src="/store-purchase-insights.js"></script><script defer src="/store-favourites.js"></script><script defer src="/store-cart.js"></script><script defer src="/store-payment.js"></script><script defer src="/store-checkout-recovery.js"></script><script defer src="/store.js"></script><script defer src="/store-navigation-feedback.js"></script><script defer src="/store-prefetch.js"></script><script defer src="/store-route.js"></script><script defer src="/store-interaction.js"></script><script defer src="/store-sync.js"></script><script defer src="/store-install.js"></script><script defer src="/store-planner.js"></script><script defer src="/store-search.js"></script>'+(settings.promotions?.motion===false?'':'<script defer src="/store-motion.js"></script>')).replace('width=device-width,initial-scale=1','width=device-width,initial-scale=1,viewport-fit=cover');
}
