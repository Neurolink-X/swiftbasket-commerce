'use strict';
// Only a random checkout key and a hash are kept; never store address, recipient or payment information.
const checkoutRecoveryKey=()=> 'swiftbasket-checkout-attempt-v1:'+String(user?.id||'guest');let checkingCheckout=false;
function checkoutPending(){try{const p=JSON.parse(sessionStorage.getItem(checkoutRecoveryKey())||'null');return p&&typeof p.key==='string'&&typeof p.hash==='string'?p:null}catch{return null}}
function forgetCheckout(){try{sessionStorage.removeItem(checkoutRecoveryKey())}catch{}}
async function recoverCheckout(show=false){
 const pending=checkoutPending();if(!pending||!user)return false;if(checkingCheckout)return true;checkingCheckout=true;
 try{const r=await api('checkout/status?key='+encodeURIComponent(pending.key));if(r.found){forgetCheckout();cartReady=false;$('#info-content').innerHTML='<h2>Previous order found</h2><p>Your order was already saved. Do not create or pay for it again.</p><p>'+money(r.total)+'</p><a class="primary" href="/account/orders?order='+encodeURIComponent(r.id)+'">View order and payment status</a>';openDialog('#info-dialog');void syncUser();return true}if(show){toast('No saved order found. Retry the same details, or clear the attempt from the cart.');if(!document.querySelector('#clear-checkout-attempt'))document.querySelector('#recover-checkout')?.insertAdjacentHTML('afterend','<button class="filter" id="clear-checkout-attempt">Start a new attempt</button>')}return false}catch(e){if(show)toast('Could not check previous order. Retry when connected.');return true}finally{checkingCheckout=false}
}
async function submitRecoverableCheckout(payload){
 const {idempotencyKey,...details}=payload;
 const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(details))))].map(n=>n.toString(16).padStart(2,'0')).join('');
 const previous=checkoutPending();
 if(previous&&previous.hash!==hash){const found=await recoverCheckout(false);if(found)throw Error('Check your previous order before continuing.');throw Error('Previous checkout details differ. Check previous order or retry with the original details.')}
 const key=previous?.key||idempotencyKey;
 try{sessionStorage.setItem(checkoutRecoveryKey(),JSON.stringify({key,hash}))}catch{}
 try{const order=await api('checkout','POST',{...payload,idempotencyKey:key});forgetCheckout();return order}catch(e){if(e.status&&e.status>=400&&e.status<500){const r=await api('checkout/status?key='+encodeURIComponent(key)).catch(()=>null);if(r&&!r.found)forgetCheckout()}throw e}
}

document.addEventListener('click',async e=>{if(!e.target.closest('#clear-checkout-attempt')||busy||checkingCheckout)return;const pending=checkoutPending();if(!pending)return;busy=true;try{const r=await api('checkout/status?key='+encodeURIComponent(pending.key));if(r.found){await recoverCheckout(true);return}forgetCheckout();toast('Previous attempt cleared. Check My orders before placing another order.');renderCart()}catch{toast('Could not verify the previous attempt. Try again.')}finally{busy=false;if($('#cart-dialog').open)renderCart()}});
