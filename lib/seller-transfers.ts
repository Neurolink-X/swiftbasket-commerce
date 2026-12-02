import type {DatabaseBinding} from './database';
import {ApiError,text,integer} from './domain';
const eligible="f.status='delivered' AND o.status='placed' AND ((o.payment='cod' AND o.payment_status='collected') OR (o.payment='manual_upi' AND o.payment_status='verified')) AND s.sample=0 AND NOT EXISTS(SELECT 1 FROM return_requests r JOIN order_items ri ON ri.id=r.order_item_id WHERE ri.fulfilment_id=f.id AND r.status!='rejected') AND NOT EXISTS(SELECT 1 FROM seller_transfer_records x WHERE x.fulfilment_id=f.id)";
const gross='(SELECT COALESCE(SUM(i.quantity*i.unit_price),0) FROM order_items i WHERE i.fulfilment_id=f.id)';
export async function sellerTransfers(db:DatabaseBinding,actor:string,admin:boolean,shopId:string|null,method:string,id:string|undefined,body:any,url:URL){
 const all=async(q:string,...args:any[])=>((await db.prepare(q).bind(...args).all()).results||[]) as any[];
 const one=async(q:string,...args:any[])=>db.prepare(q).bind(...args).first() as Promise<any>;
 const stmt=(q:string,...args:any[])=>db.prepare(q).bind(...args),at=new Date().toISOString();
 const audit=(action:string,entity:string)=>stmt('INSERT INTO audit_log(actor_id,action,entity_id,created_at) VALUES(?,?,?,?)',actor,action,entity,at);
 if(method==='GET'&&!id){
  const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000),view=url.searchParams.get('view')||'recorded';
  if(!['recorded','eligible'].includes(view)||(!admin&&view==='eligible'))throw new ApiError(400,'Invalid transfer view.');
  const rows=view==='eligible'?await all("SELECT f.id AS fulfilment_id,f.order_id,s.name AS shop_name,"+gross+" AS gross_item_value FROM fulfilments f JOIN orders o ON o.id=f.order_id JOIN shops s ON s.id=f.shop_id WHERE "+eligible+" AND "+gross+">0 ORDER BY f.updated_at DESC,f.id LIMIT 21 OFFSET ?",(page-1)*20):await all("SELECT x.fulfilment_id,x.shop_id,x.gross_item_value,x.amount,x.reference,x.note,x.recorded_at,x.response_status,x.response_note,x.responded_at,f.order_id,s.name AS shop_name FROM seller_transfer_records x JOIN fulfilments f ON f.id=x.fulfilment_id JOIN shops s ON s.id=x.shop_id "+(admin?'':'WHERE x.shop_id=?')+" ORDER BY x.recorded_at DESC,x.fulfilment_id LIMIT 21 OFFSET ?",...(admin?[]:[shopId]),(page-1)*20);
  return {items:rows.slice(0,20),page,hasMore:rows.length>20};
 }
 if(admin&&method==='POST'&&!id){
  const fid=text(body.fulfilmentId,'Fulfilment',1,100),amount=integer(body.amount,'Actual amount in paise',1,10000000000),reference=text(body.reference,'Bank transfer reference',6,64).toUpperCase(),note=text(body.note,'Reconciliation note',10,1000);
  if(!/^[A-Z0-9-]+$/.test(reference)||body.confirmedInBank!==true||body.confirmedSeller!==true)throw new ApiError(400,'Confirm actual bank debit and correct seller beneficiary.');
  const previous=await one('SELECT amount,reference,note FROM seller_transfer_records WHERE fulfilment_id=?',fid);
  if(previous){if(Number(previous.amount)===amount&&previous.reference===reference&&previous.note===note)return {ok:true,replayed:true};throw new ApiError(409,'Transfer already recorded. Contact support for reconciliation.')}
  const sql="INSERT INTO seller_transfer_records(fulfilment_id,shop_id,gross_item_value,amount,reference,note,recorded_by,recorded_at) SELECT f.id,f.shop_id,"+gross+",?,?,?,?,? FROM fulfilments f JOIN orders o ON o.id=f.order_id JOIN shops s ON s.id=f.shop_id WHERE f.id=? AND "+eligible+" AND "+gross+">=? ON CONFLICT DO NOTHING";
  const result=await db.batch([stmt(sql,amount,reference,note,actor,at,fid,amount),stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM seller_transfer_records WHERE fulfilment_id=? AND recorded_by=? AND recorded_at=?)",actor,'seller_transfer.recorded',fid,at,fid,actor,at)]);
  if(!result[0].meta.changes)throw new ApiError(409,'Cannot record transfer. Check delivery, actual payment, returns, amount and unique reference.');
  return {ok:true};
 }
 if(!admin&&method==='PUT'&&id){
  const status=text(body.status,'Response');if(!['acknowledged','disputed'].includes(status))throw new ApiError(400,'Invalid response.');
  const note=status==='disputed'?text(body.note,'Dispute details',10,1000):'';
  const row=await one('SELECT response_status,response_note FROM seller_transfer_records WHERE fulfilment_id=? AND shop_id=?',id,shopId);if(!row)throw new ApiError(404,'Transfer not found.');
  if(row.response_status===status&&row.response_note===note)return {ok:true,replayed:true};
  const result=await db.batch([stmt("UPDATE seller_transfer_records SET response_status=?,response_note=?,responded_at=? WHERE fulfilment_id=? AND shop_id=? AND response_status='pending'",status,note,at,id,shopId),stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM seller_transfer_records WHERE fulfilment_id=? AND shop_id=? AND responded_at=?)",actor,'seller_transfer.'+status,id,at,id,shopId,at)]);
  if(!result[0].meta.changes)throw new ApiError(409,'Response already recorded. Contact support for correction.');return {ok:true};
 }
 throw new ApiError(404,'Transfer action not found.');
}
