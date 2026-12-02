'use strict';
let navigationSequence=0,navigationController,routeRead,renderedRoute=location.pathname+location.search;window.routeCatalogue=params=>{if(routeRead?.key===params.toString()){const work=routeRead.work;routeRead=null;return work}return null};
window.navigateStore=async function(url,{pop=false}={}){
 const target=new URL(url,location.origin);if(target.origin!==location.origin)return location.assign(url);
 const destination=target.pathname+target.search;if(!pop&&destination===renderedRoute&&!document.body.classList.contains('store-navigating')){window.sbHideNavigation?.();return}
 if(!pop){const next={storeRoute:true,pendingRoute:true};if(history.state?.pendingRoute)history.replaceState(next,'',destination+target.hash);else history.pushState(next,'',destination+target.hash)}
 const seq=++navigationSequence;navigationController?.abort();navigationController=new AbortController();catalogueController?.abort();requestId++;
 document.body.classList.add('store-navigating');window.sbShowNavigation?.(target.pathname==='/'?'Opening home…':'Opening collection…');clearTimeout(searchTimer);$('#result-count').textContent='Opening collection…';showCatalogueLoading();
 const match=target.pathname.match(/^\/shop\/(category|sector|mode)\/([a-z0-9-]+)$/),kind=match?.[1],slug=match?.[2],nextCategory=kind==='category'?cats.find(([name])=>categorySlug(name)===slug)?.[0]:'All',nextMode=kind==='mode'&&['quick','shop'].includes(slug)?slug:'all';
 document.querySelectorAll('#category-rail button[data-category]').forEach(b=>{const on=b.dataset.category===nextCategory;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});document.querySelectorAll('[data-mode]').forEach(b=>{const on=b.dataset.mode===nextMode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});document.querySelectorAll('[data-sector]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sector===(kind==='sector'?slug:'all'))));
 routeRead=null;const q0=target.searchParams;if((match||target.pathname==='/')&&nextCategory&&![...q0.keys()].some(k=>k==='genre'||k==='ply'||k.startsWith('spec_'))){const params=new URLSearchParams({q:(q0.get('q')||'').slice(0,100),category:nextCategory,mode:nextMode,sort:'featured',page:'1',pin:deliveryPin,inStock:'false',minPrice:'',maxPrice:''});if(kind==='sector')params.set('sector',slug);if(q0.get('real')==='1')params.set('real','1');if(q0.get('listing'))params.set('listing',q0.get('listing'));const work=api('products?'+params,'GET',undefined,navigationController.signal);work.catch(()=>{});routeRead={key:params.toString(),work}}
 try{
  const prefetched=window.takeStorePrefetch?.(target.href,navigationController.signal);const response=await (prefetched||storeFetch(target.href,{signal:navigationController.signal,credentials:'same-origin'}));
  if(!response.ok)throw Error('Route unavailable');
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');if(seq!==navigationSequence)return;
  const incoming=doc.querySelector('main'),old=document.querySelector('main'),shelf=$('#shelves');
  if(!incoming||!old||!incoming.querySelector('#shelves')||!doc.querySelector('#catalogue-schema')||doc.body.dataset.configVersion!==shopScope.configVersion||doc.body.dataset.storeDegraded!==document.body.dataset.storeDegraded)throw Error('Store configuration changed');
  const next=document.importNode(incoming,true);
  catalogueController?.abort();requestId++;collectionObserver?.disconnect();clipRequest++;vendorRequest++;recentRequest++;recommendationRequests.clear();
  // Preserve shelf input listeners and authenticated header/dialog state.
  next.querySelector('#shelves').replaceWith(shelf);old.replaceWith(next);
  for(const k of ['shopKind','shopCategory','shopSector','shopMode','shopTitle']){delete shopScope[k];if(doc.body.dataset[k]!==undefined)shopScope[k]=doc.body.dataset[k]}
  document.title=doc.title;
  const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=doc.querySelector('meta[name="description"]')?.content||'';
  document.querySelector('meta[name="robots"]')?.remove();const robots=doc.querySelector('meta[name="robots"]');if(robots)document.head.append(document.importNode(robots,true));
  renderedRoute=destination;history.replaceState({storeRoute:true},'',target.pathname+target.search+target.hash);
  const q=target.searchParams;category=shopScope.shopCategory||'All';sectorFilter=shopScope.shopSector||'all';mode=shopScope.shopMode||'all';page=1;vendorId='';barcodeQuery='';savedOnly=false;selectedSpecs={};
  $('#search').value=(q.get('q')||'').slice(0,100);$('#in-stock').checked=false;$('#listing-type').value=q.get('listing')||'';$('#min-price').value='';$('#max-price').value='';$('#sort').value='featured';$('#catalogue-refine').open=false;
  for(const f of catalogueSchema[category]?.facets||[]){const v=q.get('spec_'+f.key)||(['genre','ply'].includes(f.key)?q.get(f.key):null);if(v&&v.length<=150&&(!f.fixed||f.options.includes(v)))selectedSpecs[f.key]=v}
  catalog=[];total=0;pages=0;showCatalogueLoading();
  const now=$('#shop-now');if(now)now.onclick=()=>$('#shelves').scrollIntoView({behavior:'smooth'});
  renderDiscovery();$('#results-title').textContent=shopScope.shopTitle||document.body.dataset.catalogueTitle||'Discover products';updateCartReminder();document.dispatchEvent(new Event('swiftbasket:route-changed'));window.scrollTo(0,0);await load();
  if(seq!==navigationSequence)return;
  if(!shopScope.shopKind){void loadCollections();void loadOffers();void loadClips();void loadVendors();void loadRecentlyViewed();void loadRecommendations('#recommended-section','',[],8)}
 }catch(e){if(e.name!=='AbortError'&&seq===navigationSequence){if(!navigator.onLine){$('#products').removeAttribute('aria-busy');$('#products').replaceChildren();$('#empty').hidden=false;$('#empty').querySelector('h3').textContent='Connection unavailable';$('#empty').querySelector('p').textContent='Reconnect and select the collection again.';$('#result-count').textContent='Offline';renderDiscovery()}else location.replace(target.href)}}
 finally{if(seq===navigationSequence){routeRead=null;document.body.classList.remove('store-navigating');window.sbHideNavigation?.()}}
};
history.replaceState({...history.state,storeRoute:true},'',location.href);
window.addEventListener('popstate',()=>{const active=document.querySelector('dialog[open]');if(active){active.close();detailSeq++;if(location.pathname+location.search===renderedRoute&&!document.body.classList.contains('store-navigating'))return}if(location.pathname+location.search===renderedRoute&&!document.body.classList.contains('store-navigating'))return;void window.navigateStore(location.href,{pop:true})});
document.addEventListener('click',e=>{const a=e.target.closest?.('main a[href],header a.logo,.store-footer a[href]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;const u=new URL(a.href,location.origin);if(u.origin!==location.origin||!(u.pathname==='/'||/^\/shop\/(category|sector|mode)\/[a-z0-9-]+$/.test(u.pathname)))return;e.preventDefault();void window.navigateStore(u.href)});
document.addEventListener('click',e=>{const button=e.target.closest?.('[data-budget]');if(!button)return;const n=Number(button.dataset.budget);if(!Number.isFinite(n)||n<0)return;$('#max-price').value=n?String(n):'';page=1;void load();$('#shelves').scrollIntoView({block:'start',behavior:'smooth'})});
