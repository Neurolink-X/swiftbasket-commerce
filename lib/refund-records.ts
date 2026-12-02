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
 const eligible="o.status='placed' AND o.payment='manual_upi' AND o.payment_status='refund_required' AND o.total=? AND EXISTS(SELECT 1 FROM fulfilments f WHERE f.order_id=o.id) AND NOT EXISTS(SELECT 1 FROM fulfilments f WHERE f.order_id=o.id AND f.status!='cancelled') AND EXISTS(SELECT 1 FROM payment_claims c WHERE c.order_id=o.id AND c.status='verified' AND c.amount=o.total)";
 const result=await db.batch([stmt("INSERT INTO order_refund_records(order_id,amount,reference,note,recorded_by,recorded_at) SELECT o.id,?,?,?,?,? FROM orders o WHERE o.id=? AND "+eligible+" ON CONFLICT DO NOTHING",amount,reference,note,actor,at,id,amount),stmt("UPDATE orders SET payment_status='refunded' WHERE id=? AND payment_status='refund_required' AND EXISTS(SELECT 1 FROM order_refund_records r WHERE r.order_id=orders.id AND r.reference=? AND r.recorded_by=? AND r.recorded_at=?)",id,reference,actor,at),stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM order_refund_records r WHERE r.order_id=? AND r.reference=? AND r.recorded_by=? AND r.recorded_at=?)",actor,'refund.recorded',id,at,id,reference,actor,at)]);
 if(!result[0].meta.changes){const r=await one('SELECT amount,reference,note FROM order_refund_records WHERE order_id=?',id);if(r&&Number(r.amount)===amount&&r.reference===reference&&r.note===note)return {ok:true,replayed:true};throw new ApiError(409,'Refund cannot be recorded. Check cancelled shipments, verified payment and unique bank reference.')}
 return {ok:true};
}
