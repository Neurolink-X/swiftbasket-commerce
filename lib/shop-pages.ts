import {bookMarketLinks} from './book-market';
import {sectorGroups,type PlatformSettings} from './platform';
import {categorySlug,categoryPath} from './seo';
import {platformStorefront} from './platform-storefront';
import {categoryPhoto,photo,departmentVisual} from './home-merchandising';
const esc=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
export function resolveShopScope(settings:PlatformSettings,kind:string,slug:string){
 if(kind==='category'){const c=settings.enabledCategories.find(c=>categorySlug(c)===slug);return c?{kind,slug,title:c,category:c,sector:'all',mode:'all',categories:[c]}:null}
 if(kind==='sector'){const g=sectorGroups(settings).find(g=>g.key===slug);return g?{kind,slug,title:g.label,category:'All',sector:g.key,mode:'all',categories:g.categories}:null}
 if(kind==='mode'&&slug==='all')return {kind,slug,title:'All products',category:'All',sector:'all',mode:'all',categories:settings.enabledCategories};
 if(kind==='mode'&&(slug==='quick'||slug==='shop')&&settings.shoppingModes.includes(slug))return {kind,slug,title:slug==='quick'?'Quick essentials':'Marketplace',category:'All',sector:'all',mode:slug,categories:settings.enabledCategories};
 return null;
}
type Scope=NonNullable<ReturnType<typeof resolveShopScope>>;
export function shopPage(settings:PlatformSettings,scope:Scope){
 const title=esc(scope.title),brand=esc(settings.brandName),c=scope.categories[0],image=categoryPhoto(c,settings);
 const tiles=scope.kind!=='mode'&&scope.categories.length>1?'<nav class="shop-tiles" aria-label="Collections in '+title+'">'+scope.categories.map(c=>'<a href="/shop'+categoryPath(c)+'">'+departmentVisual(c,settings)+'<strong>'+esc(c)+'</strong></a>').join('')+'</nav>':'';
 const hero='<section class="shop-intro"><div><nav class="shop-crumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>'+title+'</span></nav><h1>'+title+'</h1><p id="mode-description">Browse current products, prices and availability.</p></div>'+(image?'<div class="shop-cover">'+photo(image,title+' collection',320,180,true)+'</div>':'')+'</section>'+tiles+(scope.categories.includes('Books')?bookMarketLinks(settings):'')+(scope.categories.includes('Corrugated boxes')?'<nav class="book-links"><a href="/box-studio">Configure custom boxes &amp; compare quotes</a></nav>':'');
 let html=platformStorefront(settings);
 const main=html.indexOf('<main>'),railEnd=html.indexOf('</nav>',main)+6,shelf=html.indexOf('<section id="shelves">'),shelfEnd=html.indexOf('</section>',shelf)+10,mainEnd=html.indexOf('</main>',shelfEnd);
 if(main<0||railEnd<main||shelf<railEnd||shelfEnd<shelf||mainEnd<shelfEnd)throw Error('Storefront structure changed');
 const repeat=html.slice(shelfEnd,mainEnd).match(/<section class="repeat-section"[\s\S]*?<\/section>/)?.[0]||'<section class="repeat-section" id="repeat-section" hidden><div id="repeat-products" class="collection-products"></div></section>';
 html=html.slice(0,railEnd)+hero+'<div id="categories" hidden></div><section id="cart-reminder" class="cart-reminder" hidden></section>'+html.slice(shelf,shelfEnd).replace(/(<h2 id="results-title">)[\s\S]*?<\/h2>/,(_,start)=>start+title+'</h2>')+repeat+html.slice(mainEnd);
 return html.replace(/<body([^>]*)>/,(_,attrs)=>'<body'+attrs+' data-shop-kind="'+esc(scope.kind)+'" data-shop-category="'+esc(scope.category)+'" data-shop-sector="'+esc(scope.sector)+'" data-shop-mode="'+esc(scope.mode)+'" data-shop-title="'+title+'">')
 .replace(/<title>.*?<\/title>/,'<title>'+title+' | '+brand+'</title>')
 .replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="Browse '+title+' at '+brand+'">')
 .replace('</head>','<meta name="robots" content="noindex,follow"></head>');
}
