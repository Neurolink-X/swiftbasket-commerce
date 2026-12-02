import {catalogueSearch,searchIntent} from './catalogue-search';
import {seedProducts,sampleBoxSpecs} from './seed-products';
import {defaultPlatform,productEnabled,sectorGroups} from './platform';
import {catalogueSchema} from './product-specifications';
/** Explicit read-only preview while the NEW isolated database has not been configured. Never a fallback for DB failures. */
export function previewCatalogue(request:Request,path:string[]){
 const url=new URL(request.url),products=seedProducts.map(p=>({...p,id:'sample-'+p.id,price:p.price*100,mrp:p.mrp*100,stock:50,specifications:JSON.stringify(sampleBoxSpecs[p.id]||{}),sample:1,previewOnly:true,status:'approved',description:'Read-only preview product. No real order or payment is available before database setup.',shop_name:'Sample catalogue',rating:null,review_count:0}));
 if(path.join('/')==='catalogue/schema'){const category=url.searchParams.get('category');if(category&&!defaultPlatform.enabledCategories.includes(category))return null;return {version:defaultPlatform.version,categories:catalogueSchema(category?[category]:defaultPlatform.enabledCategories,defaultPlatform.shoppingModes),setupPending:true};}
 if(path.join('/')==='boxes/suppliers')return {items:[],page:1,hasMore:false,setupPending:true};
 if(path.join('/')==='vendors')return {items:[],page:1,hasMore:false,setupPending:true};
 if(path.join('/')==='frequently-bought')return {items:[],setupPending:true};
 if(path.join('/')==='product-clips')return {items:[],setupPending:true};
 if(path.join('/')==='recommendations'){if(url.searchParams.get('sample')!=='true')return {items:[],setupPending:true};const category=url.searchParams.get('category'),exclude=new Set((url.searchParams.get('exclude')||'').split(','));return {items:products.filter(p=>productEnabled(defaultPlatform,p)&&p.category===category&&!exclude.has(p.id)).slice(0,6),setupPending:true}}
 if(path.join('/')==='offers')return {offers:[],setupPending:true};
 if(path.join('/')==='platform')return {settings:defaultPlatform,setupPending:true};
 if(path.join('/')==='me')return {user:null,shop:null,database:'not_configured',setupPending:true,mode:'preview',settings:defaultPlatform};
 if(path[0]!=='products')return null;
 if(path[1]){const p=products.find(p=>p.id===path[1]&&productEnabled(defaultPlatform,p));return p?{product:p,reviews:[],setupPending:true}:null}
 const intent=searchIntent(url.searchParams.get('q')||''),q=intent.query.toLowerCase(),category=url.searchParams.get('category'),mode=url.searchParams.get('mode');const search=q?catalogueSearch(q):null;let list=products.filter(p=>productEnabled(defaultPlatform,p)&&(!search||(search.terms.length>0&&search.terms.every(variants=>variants.some(v=>[p.name,p.category,p.size,p.description,p.specifications].some(field=>field.toLowerCase().includes(v))))))&&(!category||category==='All'||p.category===category)&&(!mode||mode==='all'||p.mode===mode));
 const sector=url.searchParams.get('sector');if(sector&&sector!=='all'){const group=sectorGroups(defaultPlatform).find(g=>g.key===sector);list=list.filter(p=>group?.categories.includes(p.category))}if(url.searchParams.has('isbn')||url.searchParams.has('vendor')||url.searchParams.get('real')==='1')list=[];
 if(url.searchParams.get('listing')&&url.searchParams.get('listing')!=='Single')list=[];
 for(const [key,value] of url.searchParams)if(key.startsWith('spec_'))list=list.filter(p=>sampleBoxSpecs[Number(p.id.replace('sample-',''))]?.[key.slice(5)]===value); // explicitly illustrative box specifications only
 if(url.searchParams.has('barcode')){const code=url.searchParams.get('barcode')||'';list=list.filter(p=>'SB-'+p.id.toUpperCase()===code.toUpperCase())}
 const min=url.searchParams.get('minPrice')||intent.minPrice,max=url.searchParams.get('maxPrice')||intent.maxPrice;if(min)list=list.filter(p=>p.price>=Number(min));if(max)list=list.filter(p=>p.price<=Number(max));if(url.searchParams.get('inStock')==='true')list=list.filter(p=>p.stock>0);
 if(url.searchParams.get('sort')==='low')list.sort((a,b)=>a.price-b.price);if(url.searchParams.get('sort')==='high')list.sort((a,b)=>b.price-a.price);const limit=Math.min(24,Math.max(1,Math.floor(Number(url.searchParams.get('limit'))||24))),page=Math.max(1,Math.floor(Number(url.searchParams.get('page'))||1));if(url.searchParams.get('view')==='collection')return {products:list.slice(0,Math.min(limit,8)).map(({id,name,category,price,size,image,sample})=>({id,name,category,price,size,image,sample})),configurationVersion:defaultPlatform.version,setupPending:true};return {products:list.slice((page-1)*limit,page*limit),total:list.length,page,pages:Math.ceil(list.length/limit),settings:defaultPlatform,setupPending:true,...(search||intent.minPrice||intent.maxPrice?{search:{corrections:search?.corrections||{},limited:search?.limited||false,minPrice:intent.minPrice,maxPrice:intent.maxPrice}}:{})};
}
