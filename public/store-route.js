'use strict';
let navigationSequence=0,navigationController;
window.navigateStore=async function(url,{pop=false}={}){
 const target=new URL(url,location.origin);if(target.origin!==location.origin)return location.assign(url);
 const seq=++navigationSequence;navigationController?.abort();navigationController=new AbortController();
 document.body.classList.add('store-navigating');$('#result-count').textContent='Opening collection…';
 try{
  const response=await fetch(target.href,{signal:navigationController.signal,credentials:'same-origin'});
  if(!response.ok)throw Error('Route unavailable');
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');if(seq!==navigationSequence)return;
  const incoming=doc.querySelector('main'),old=document.querySelector('main'),shelf=$('#shelves');
  if(!incoming||!old||!incoming.querySelector('#shelves')||!doc.querySelector('#catalogue-schema')||doc.body.dataset.configVersion!==shopScope.configVersion)throw Error('Store configuration changed');
  const next=document.importNode(incoming,true);
  catalogueController?.abort();requestId++;collectionObserver?.disconnect();clipRequest++;vendorRequest++;recentRequest++;recommendationRequests.clear();
  // Preserve shelf input listeners and authenticated header/dialog state.
  next.querySelector('#shelves').replaceWith(shelf);old.replaceWith(next);
  for(const k of ['shopKind','shopCategory','shopSector','shopMode','shopTitle']){delete shopScope[k];if(doc.body.dataset[k]!==undefined)shopScope[k]=doc.body.dataset[k]}
  document.title=doc.title;
  const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=doc.querySelector('meta[name="description"]')?.content||'';
  document.querySelector('meta[name="robots"]')?.remove();const robots=doc.querySelector('meta[name="robots"]');if(robots)document.head.append(document.importNode(robots,true));
  if(!pop)history.pushState({storeRoute:true},'',target.pathname+target.search+target.hash);
  const q=target.searchParams;category=shopScope.shopCategory||'All';sectorFilter=shopScope.shopSector||'all';mode=shopScope.shopMode||'all';page=1;vendorId='';barcodeQuery='';savedOnly=false;selectedSpecs={};
  $('#search').value=(q.get('q')||'').slice(0,100);$('#in-stock').checked=false;$('#min-price').value='';$('#max-price').value='';$('#sort').value='featured';$('#catalogue-refine').open=false;
  for(const f of catalogueSchema[category]?.facets||[]){const v=q.get('spec_'+f.key)||(['genre','ply'].includes(f.key)?q.get(f.key):null);if(v&&v.length<=150&&(!f.fixed||f.options.includes(v)))selectedSpecs[f.key]=v}
  catalog=[];total=0;pages=0;$('#products').replaceChildren();$('#empty').hidden=true;$('#pagination')?.remove();
  const now=$('#shop-now');if(now)now.onclick=()=>$('#shelves').scrollIntoView({behavior:'smooth'});
  renderDiscovery();updateCartReminder();document.dispatchEvent(new Event('swiftbasket:route-changed'));window.scrollTo(0,0);await load();
  if(seq!==navigationSequence)return;
  if(!shopScope.shopKind){void loadCollections();void loadOffers();void loadClips();void loadVendors();void loadRecentlyViewed();void loadRecommendations('#recommended-section','',[],8)}
 }catch(e){if(e.name!=='AbortError'&&seq===navigationSequence)location.assign(target.href)}
 finally{if(seq===navigationSequence)document.body.classList.remove('store-navigating')}
};
history.replaceState({...history.state,storeRoute:true},'',location.href);
window.addEventListener('popstate',()=>window.navigateStore(location.href,{pop:true}));
document.addEventListener('click',e=>{const a=e.target.closest?.('main a[href],header a.logo');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;const u=new URL(a.href,location.origin);if(u.origin!==location.origin||!(u.pathname==='/'||/^\/shop\/(category|sector|mode)\/[a-z0-9-]+$/.test(u.pathname)))return;e.preventDefault();void window.navigateStore(u.href)});
document.addEventListener('click',e=>{const button=e.target.closest?.('[data-budget]');if(!button)return;const n=Number(button.dataset.budget);if(!Number.isFinite(n)||n<0)return;$('#max-price').value=n?String(n):'';page=1;void load();$('#shelves').scrollIntoView({block:'start',behavior:'smooth'})});
