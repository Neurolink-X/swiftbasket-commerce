'use strict';
// Immediate feedback for ordinary document navigation (not new tabs or fragment links).
(()=>{if(window.__sbDocumentFeedback)return;window.__sbDocumentFeedback=true;let timer;const clear=()=>{clearTimeout(timer);document.body?.classList.remove('sb-document-loading')};window.addEventListener('pageshow',clear);document.addEventListener('click',e=>{if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey)return;const a=e.target.closest?.('a[href]');if(!a||a.hasAttribute('download')||a.target&&a.target!=='_self')return;const u=new URL(a.href,location.href);if(u.origin!==location.origin||u.pathname===location.pathname&&u.search===location.search)return;document.body.classList.add('sb-document-loading');clearTimeout(timer);timer=setTimeout(clear,15000)});window.addEventListener('popstate',clear);document.addEventListener('click',e=>window.sbTap?.(e),true)})();
(()=>{if(window.__swiftInstall)return;window.__swiftInstall=true;const key='swiftbasket-installed-v1';let promptEvent=null,installed=false;const standalone=()=>matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||navigator.standalone===true;
 const saved=()=>{try{return localStorage.getItem(key)==='yes'}catch{return false}};
 function remember(v){installed=v;try{v?localStorage.setItem(key,'yes'):localStorage.removeItem(key)}catch{}sync()}
 function sync(){document.querySelectorAll('[data-app-install]').forEach(el=>{el.hidden=standalone()||installed||saved()})}
 if(standalone())remember(true);else sync();
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;remember(false)});
 window.addEventListener('appinstalled',()=>{promptEvent=null;remember(true)});
 window.addEventListener('pageshow',sync);window.addEventListener('storage',sync);document.addEventListener('visibilitychange',sync);matchMedia('(display-mode: standalone)').addEventListener?.('change',()=>{if(standalone())remember(true);else sync()});
 document.addEventListener('click',async e=>{const button=e.target.closest?.('[data-install-app]');if(!button||standalone()||installed||saved())return;const help=button.parentElement.querySelector('[data-install-help]');if(promptEvent){const p=promptEvent;promptEvent=null;button.disabled=true;try{await p.prompt();const result=await p.userChoice;if(result.outcome==='accepted')remember(true);else{help.hidden=false;help.textContent='Installation dismissed. You can use your browser menu to install later.'}}catch{help.hidden=false;help.textContent='Use your browser menu to install this site if available.'}finally{button.disabled=false}return}
 help.hidden=false;const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;help.textContent=ios?'In Safari, tap Share, then Add to Home Screen (or Open as Web App).':/Android/i.test(navigator.userAgent)?'Open this website in Chrome or a supported browser, then choose Install app or Add to Home screen from its menu.':'Use the install icon in the address bar or the browser menu (Install app / Add to Dock), if supported.'});
 if('serviceWorker'in navigator&&window.isSecureContext)navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>{});
 // Next client navigation may add the footer after this script runs.
 new MutationObserver(records=>{if(records.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&(n.matches?.('[data-app-install]')||n.querySelector?.('[data-app-install]')))))sync()}).observe(document.body,{childList:true,subtree:true});
})();

/* Footer is open on desktop, compact accordions on mobile; no extra dependencies. */
(()=>{const media=matchMedia('(max-width:700px)');function syncFooter(){document.querySelectorAll('.store-footer details.footer-group').forEach(group=>{group.open=!media.matches})}syncFooter();media.addEventListener?.('change',syncFooter)})();
