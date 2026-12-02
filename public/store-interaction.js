'use strict';
(()=>{if(window.sbTap)return;let current=null,count=0;const timers=new WeakMap(),pending=new WeakMap();
const root=document.documentElement;document.addEventListener('pointerdown',()=>root.dataset.sbInput='pointer',{capture:true,passive:true});document.addEventListener('keydown',e=>{if(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End','Enter',' '].includes(e.key))root.dataset.sbInput='keyboard'},true);
window.sbTap=e=>{const target=e.target.closest?.('button:not([disabled]),a[href],input[type=submit]');if(!target||e.button!==0||target.getAttribute('aria-disabled')==='true')return;current=target;setTimeout(()=>{if(current===target)current=null},0);clearTimeout(timers.get(target));target.classList.add('sb-tap');timers.set(target,setTimeout(()=>target.classList.remove('sb-tap'),240))};
window.sbFeedbackStart=()=>{const target=current;if(!target)return ()=>{};count++;pending.set(target,(pending.get(target)||0)+1);target.classList.add('sb-action-pending');document.body.classList.add('sb-action-loading');let done=false;return ()=>{if(done)return;done=true;const n=(pending.get(target)||1)-1;pending.set(target,n);if(!n)target.classList.remove('sb-action-pending');if(--count===0)document.body.classList.remove('sb-action-loading')}};
document.addEventListener('submit',e=>{const submitter=e.submitter;if(submitter&&!submitter.disabled)window.sbTap({target:submitter,button:0})},true);
window.addEventListener('pageshow',()=>{if(!count)document.body.classList.remove('sb-action-loading')});
})();
