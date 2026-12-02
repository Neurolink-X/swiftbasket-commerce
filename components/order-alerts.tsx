'use client';
import {useEffect,useState} from 'react';
export default function OrderAlerts({area,onOpen}:{area:'seller'|'admin';onOpen:()=>void}){
 const [data,setData]=useState<any>(null),[error,setError]=useState(false);
 useEffect(()=>{let active=true,controller:AbortController|undefined,timer:ReturnType<typeof setTimeout>;async function poll(){if(!active)return;if(document.visibilityState==='visible'){controller=new AbortController();try{const r=await fetch('/api/'+area+'/order-alerts',{signal:controller.signal,cache:'no-store'});if(!r.ok)throw Error('Alerts unavailable');const d=await r.json();if(active){setData(d);setError(false)}}catch(e:any){if(active&&e.name!=='AbortError')setError(true)}}if(active)timer=setTimeout(poll,30000)}void poll();return()=>{active=false;clearTimeout(timer);controller?.abort()}},[area]);
 if(error)return <p className="callout" role="status">Order alerts unavailable. Open Orders to refresh manually.</p>;
 if(!data)return null;
 return <section className="panel" aria-live="polite"><div className="panel-title"><div><strong>{data.count} new fulfilment{data.count===1?'':'s'} awaiting action</strong><p>Updates every 30 seconds while this workspace is visible. UPI orders may still await bank verification.</p></div><button className="primary" onClick={onOpen}>Open orders</button></div>{data.items.slice(0,3).map((r:any)=><p key={r.fulfilment_id}>Order #{r.order_id.slice(0,8)} · {r.payment_status.replaceAll('_',' ')} · {new Date(r.created_at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})}</p>)}</section>
}
