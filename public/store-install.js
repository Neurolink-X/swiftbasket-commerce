'use strict';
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
