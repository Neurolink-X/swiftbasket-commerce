import type {DatabaseBinding} from './database';
import {ApiError,text,integer} from './domain';
import {productEnabled,type PlatformSettings} from './platform';
const reasons=['misleading','counterfeit','unsafe','incorrect_details','other'];
export async function listingReports(db:DatabaseBinding,actor:string,admin:boolean,method:string,id:string|undefined,body:any,url:URL,settings:PlatformSettings){
 const all=async(q:string,...args:any[])=>((await db.prepare(q).bind(...args).all()).results||[]) as any[];
 const one=async(q:string,...args:any[])=>db.prepare(q).bind(...args).first() as Promise<any>;
 const stmt=(q:string,...args:any[])=>db.prepare(q).bind(...args),at=new Date().toISOString();
 if(method==='GET'&&!id){
  const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000),status=url.searchParams.get('status')||'',where:string[]=[],args:any[]=[];
  if(!admin){where.push('r.reporter_id=?');args.push(actor)}
  if(status){if(!['pending','dismissed','action_taken'].includes(status))throw new ApiError(400,'Invalid report status.');where.push('r.status=?');args.push(status)}
  const items=await all("SELECT r.id,r.product_id,r.product_name,r.reason,r.details,r.status,r.note,r.version,r.created_at,r.updated_at,p.status AS product_status"+(admin?",s.name AS shop_name":"")+" FROM listing_reports r JOIN products p ON p.id=r.product_id LEFT JOIN shops s ON s.id=p.shop_id "+(where.length?'WHERE '+where.join(' AND '):'')+" ORDER BY CASE WHEN r.status='pending' THEN 0 ELSE 1 END,r.created_at DESC,r.id LIMIT 21 OFFSET ?",...args,(page-1)*20);
  return {items:items.slice(0,20),page,hasMore:items.length>20};
 }
 if(!admin&&method==='POST'&&!id){
  const productId=text(body.productId,'Product',1,100),reason=text(body.reason,'Reason'),details=text(body.details,'Details',10,1000);
  if(!reasons.includes(reason))throw new ApiError(400,'Choose a report reason.');
  const p=await one("SELECT p.*,s.owner_id FROM products p JOIN shops s ON s.id=p.shop_id WHERE p.id=? AND p.sample=0 AND s.sample=0 AND p.status='approved' AND s.status='approved'",productId);
  if(!p||!productEnabled(settings,p))throw new ApiError(404,'Published product not found.');if(p.owner_id===actor)throw new ApiError(400,'Manage your own listing from the seller centre.');
  const recent=await one("SELECT COUNT(*) AS n FROM listing_reports WHERE reporter_id=? AND created_at>=?",actor,new Date(Date.now()-86400000).toISOString());if(Number(recent.n)>=10)throw new ApiError(429,'Daily report limit reached. Contact support for urgent issues.');
  const key=crypto.randomUUID();const result=await db.batch([stmt("INSERT INTO listing_reports(id,reporter_id,product_id,product_name,reason,details,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT DO NOTHING",key,actor,p.id,p.name,reason,details,at,at),stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM listing_reports WHERE id=?)",actor,'listing.reported',key,at,key)]);
  if(!result[0].meta.changes)throw new ApiError(409,'An open report already exists for this listing.');return {id:key};
 }
 if(admin&&method==='PUT'&&id){
  const status=text(body.status,'Decision'),note=text(body.note,'Review outcome',10,1000),version=integer(body.version,'Version',1,100000000);
  if(!['dismissed','action_taken'].includes(status))throw new ApiError(400,'Choose a valid decision.');
  const row=await one("SELECT r.*,p.status AS product_status FROM listing_reports r JOIN products p ON p.id=r.product_id WHERE r.id=?",id);if(!row)throw new ApiError(404,'Report not found.');
  if(status==='action_taken'&&row.product_status==='approved')throw new ApiError(409,'Review the catalogue and unpublish the listing before recording action taken.');
  const result=await db.batch([stmt("UPDATE listing_reports SET status=?,note=?,version=version+1,updated_at=? WHERE id=? AND version=? AND status='pending' AND (?='dismissed' OR EXISTS(SELECT 1 FROM products WHERE id=listing_reports.product_id AND status!='approved'))",status,note,at,id,version,status),stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM listing_reports WHERE id=? AND version=? AND updated_at=?)",actor,'listing.report.'+status,id,at,id,version+1,at)]);
  if(!result[0].meta.changes)throw new ApiError(409,'Report or listing changed. Refresh before deciding.');return {ok:true};
 }
 throw new ApiError(404,'Report action not found.');
}
