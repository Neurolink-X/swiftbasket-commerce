import type {DatabaseBinding} from './database';
import {ApiError,integer,text} from './domain';
export async function recordFullRefund(db:DatabaseBinding,actor:string,body:any){
 const id=text(body.orderId,'Order',1,100),amount=integer(body.amount,'Refund amount in paise',1,10000000000),reference=text(body.reference,'Bank refund reference',6,64).toUpperCase(),note=text(body.note,'Bank reconciliation note',10,500);
 if(body.confirmedInBank!==true||body.confirmedRecipient!==true||!/^[A-Z0-9-]+$/.test(reference))throw new ApiError(400,'Confirm actual bank debit and correct refund beneficiary.');
 const one=async(sql:string,...args:any[])=>db.prepare(sql).bind(...args).first() as Promise<any>;
 const previous=await one('SELECT amount,reference,note FROM order_refund_records WHERE order_id=?',id);
 if(previous){if(Number(previous.amount)===amount&&previous.reference===reference&&previous.note===note)return {ok:true,replayed:true};throw new ApiError(409,'Refund already recorded. Reconcile through support.')}
 const order=await one('SELECT total,payment,payment_status FROM orders WHERE id=?',id);if(!order)throw new ApiError(404,'Order not found.');
 if(order.payment!=='manual_upi'||order.payment_status!=='refund_required'||Number(order.total)!==amount)throw new ApiError(409,'Only exact full refunds of verified UPI payments are supported.');
 const at=new Date().toISOString(),stmt=(sql:string,...args:any[])=>db.prepare(sql).bind(...args);
 const eligible="o.status='placed' AND o.payment='manual_upi' AND o.payment_status='refund_required' AND o.total=? AND NOT EXISTS(SELECT 1 FROM shipment_refund_records r WHERE r.order_id=o.id OR r.reference=?) AND EXISTS(SELECT 1 FROM fulfilments f WHERE f.order_id=o.id) AND NOT EXISTS(SELECT 1 FROM fulfilments f WHERE f.order_id=o.id AND f.status!='cancelled') AND EXISTS(SELECT 1 FROM payment_claims c WHERE c.order_id=o.id AND c.status='verified' AND c.amount=o.total)";
 const result=await db.batch([stmt("UPDATE orders SET payment_status=payment_status WHERE id=?",id),stmt("INSERT INTO order_refund_records(order_id,amount,reference,note,recorded_by,recorded_at) SELECT o.id,?,?,?,?,? FROM orders o WHERE o.id=? AND "+eligible+" ON CONFLICT DO NOTHING",amount,reference,note,actor,at,id,amount,reference),stmt("UPDATE orders SET payment_status='refunded' WHERE id=? AND payment_status='refund_required' AND EXISTS(SELECT 1 FROM order_refund_records r WHERE r.order_id=orders.id AND r.reference=? AND r.recorded_by=? AND r.recorded_at=?)",id,reference,actor,at),stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM order_refund_records r WHERE r.order_id=? AND r.reference=? AND r.recorded_by=? AND r.recorded_at=?)",actor,'refund.recorded',id,at,id,reference,actor,at)]).catch(()=>{throw new ApiError(409,'Refund reference or payment state conflicts with another record. Refresh.')});
 if(!result[1].meta.changes){const r=await one('SELECT amount,reference,note FROM order_refund_records WHERE order_id=?',id);if(r&&Number(r.amount)===amount&&r.reference===reference&&r.note===note)return {ok:true,replayed:true};throw new ApiError(409,'Refund cannot be recorded. Check cancelled shipments, verified payment and unique bank reference.')}
 return {ok:true};
}

/** Integer paise allocation over immutable shipment totals, stable ID order; shares sum exactly to paid total. */
export function allocateShipmentRefunds(total:number,rows:{id:string;gross:number}[]){
 const sorted=[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0),gross=sorted.reduce((n,r)=>n+BigInt(r.gross),BigInt(0));
 if(gross<=BigInt(0))throw new ApiError(409,'Order subtotal unavailable for allocation.');
 let cumulative=BigInt(0),previous=BigInt(0);return sorted.map(r=>{cumulative+=BigInt(r.gross);const end=BigInt(total)*cumulative/gross,amount=Number(end-previous);previous=end;return {...r,amount}});
}
export async function refundOptions(db:DatabaseBinding,orderId:string,total:number){
 const rows=((await db.prepare("SELECT f.id,f.status,s.name AS shop_name,COALESCE(SUM(i.unit_price*i.quantity),0) AS gross FROM fulfilments f JOIN shops s ON s.id=f.shop_id JOIN order_items i ON i.fulfilment_id=f.id WHERE f.order_id=? GROUP BY f.id,f.status,s.name ORDER BY f.id").bind(orderId).all()).results||[]) as any[];
 const records=((await db.prepare('SELECT fulfilment_id,amount,reference,recorded_at FROM shipment_refund_records WHERE order_id=?').bind(orderId).all()).results||[]) as any[];
 return {records,options:rows.length?allocateShipmentRefunds(Number(total),rows.map(r=>({...r,gross:Number(r.gross)}))).filter((r:any)=>r.status==='cancelled'&&!records.some(x=>x.fulfilment_id===r.id)):[]};
}
export async function recordShipmentRefund(db:DatabaseBinding,actor:string,body:any){
 const id=text(body.orderId,'Order',1,100),fid=text(body.fulfilmentId,'Shipment',1,100),amount=integer(body.amount,'Refund amount in paise',0,10000000000),reference=amount===0?'ZERO-'+fid:text(body.reference,'Bank refund reference',6,64).toUpperCase(),note=text(body.note,'Reconciliation note',10,500);
 if(amount>0&&(body.confirmedInBank!==true||body.confirmedRecipient!==true||!/^[A-Z0-9-]+$/.test(reference)))throw new ApiError(400,'Confirm actual bank debit and correct customer beneficiary.');
 if(amount===0&&body.confirmedZero!==true)throw new ApiError(400,'Confirm no money is due for this shipment.');
 const one=async(q:string,...args:any[])=>db.prepare(q).bind(...args).first() as Promise<any>,stmt=(q:string,...args:any[])=>db.prepare(q).bind(...args);
 const previous=await one('SELECT * FROM shipment_refund_records WHERE fulfilment_id=?',fid);
 if(previous){if(previous.order_id===id&&Number(previous.amount)===amount&&previous.reference===reference&&previous.note===note)return {ok:true,replayed:true};throw new ApiError(409,'Shipment refund already recorded.');}
 const order=await one("SELECT * FROM orders WHERE id=? AND payment='manual_upi' AND status='placed'",id);if(!order)throw new ApiError(404,'UPI order not found.');
 const {options}=await refundOptions(db,id,order.total),share=options.find(r=>r.id===fid);if(!share||share.amount!==amount)throw new ApiError(409,'Refund must match the cancelled shipment allocation.');
 const at=new Date().toISOString(),result=await db.batch([
 stmt('UPDATE orders SET payment_status=payment_status WHERE id=?',id),
 stmt("INSERT INTO shipment_refund_records(fulfilment_id,order_id,amount,reference,note,recorded_by,recorded_at) SELECT f.id,o.id,?,?,?,?,? FROM fulfilments f JOIN orders o ON o.id=f.order_id WHERE f.id=? AND o.id=? AND f.status='cancelled' AND o.payment_status='refund_required' AND EXISTS(SELECT 1 FROM payment_claims c WHERE c.order_id=o.id AND c.status='verified' AND c.amount=o.total) AND NOT EXISTS(SELECT 1 FROM order_refund_records r WHERE r.order_id=o.id OR r.reference=?) AND COALESCE((SELECT SUM(r.amount) FROM shipment_refund_records r WHERE r.order_id=o.id),0)+?<=o.total ON CONFLICT DO NOTHING",amount,reference,note,actor,at,fid,id,reference,amount),
 stmt("UPDATE orders SET payment_status=CASE WHEN EXISTS(SELECT 1 FROM fulfilments f WHERE f.order_id=orders.id AND f.status!='cancelled') THEN 'verified' ELSE 'refunded' END WHERE id=? AND payment_status='refund_required' AND NOT EXISTS(SELECT 1 FROM fulfilments f WHERE f.order_id=orders.id AND f.status='cancelled' AND NOT EXISTS(SELECT 1 FROM shipment_refund_records r WHERE r.fulfilment_id=f.id)) AND EXISTS(SELECT 1 FROM shipment_refund_records r WHERE r.fulfilment_id=? AND r.reference=? AND r.recorded_at=?)",id,fid,reference,at),
 stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM shipment_refund_records WHERE fulfilment_id=? AND reference=? AND recorded_at=?)",actor,'refund.shipment_recorded',fid,at,fid,reference,at)]).catch(()=>{throw new ApiError(409,'Refund reference or payment state conflicts with another record. Refresh.')});
 if(!result[1].meta.changes)throw new ApiError(409,'Shipment refund conflicted with another record or payment state. Refresh.');
 return {ok:true};
}
