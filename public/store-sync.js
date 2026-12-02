'use strict';
// Invalidation signals contain no customer IDs, amounts, or other private data.
// They are hints only; receiving tabs must re-read authorized server state.
(()=>{const key='swiftbasket-commerce-change';const dispatch=(remote)=>window.dispatchEvent(new CustomEvent('swiftbasket:changed',{detail:{remote}}));window.sbChanged=()=>{try{localStorage.setItem(key,Date.now()+':'+Math.random())}catch{}dispatch(false)};window.addEventListener('storage',e=>{if(e.key===key&&e.newValue)dispatch(true)});
if(!document.querySelector('#products'))return;
let timer,last=Date.now(),dirty=false;const safe=()=>typeof sessionReady!=='undefined'&&sessionReady&&!document.hidden&&!busy&&!userSync&&!cartReading&&!savingIds.size&&!document.querySelector('dialog[open]');
function refresh(){dirty=true;clearTimeout(timer);if(!safe())return;timer=setTimeout(async()=>{if(!safe())return;dirty=false;last=Date.now();try{const me=await api('me');if(me.user?.id!==user?.id){location.reload();return}if(me.settings)applyPlatform(me.settings);if(user)await syncUser();await load()}catch{dirty=true}},300)}
window.addEventListener('swiftbasket:changed',e=>{if(e.detail?.remote)refresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&(dirty||Date.now()-last>30000))refresh()});document.addEventListener('close',()=>{if(dirty)refresh()},true);window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
})();
