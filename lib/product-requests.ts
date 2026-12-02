import {ApiError,text,integer,pin} from './domain';
import {productEnabled,type PlatformSettings} from './platform';
import type {DatabaseBinding} from './database';
export async function productRequests(db:DatabaseBinding,actor:string,scope:'account'|'seller'|'admin',shopId:string|null,method:string,id:string|undefined,body:any,settings:PlatformSettings,url:URL){
 const all=async(q:string,...a:any[])=>((await db.prepare(q).bind(...a).all()).results||[]) as any[];
 const one=async(q:string,...a:any[])=>db.prepare(q).bind(...a).first() as Promise<any>;
 const stmt=(q:string,...a:any[])=>db.prepare(q).bind(...a),at=new Date().toISOString();
 const audit=(action:string,id:string)=>stmt('INSERT INTO audit_log(actor_id,action,entity_id,created_at) VALUES(?,?,?,?)',actor,action,id,at);
 const seller=scope==='seller'?await one("SELECT id,status FROM shops WHERE id=? AND sample=0",shopId):null;
 if(scope==='seller'&&(!seller||seller.status!=='approved'))throw new ApiError(403,'Approved shop required.');
 if(method==='GET'&&!id){const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000);const where=scope==='account'?'WHERE r.buyer_id=?':scope==='seller'?'WHERE r.shop_id=?':'';const args=scope==='account'?[actor]:scope==='seller'?[shopId]:[];const rows=await all("SELECT r.id,r.category,r.title,r.details,r.quantity,r.pin,r.shop_id,r.product_id,r.response,r.status,r.version,r.created_at,r.updated_at,s.name AS shop_name FROM product_requests r LEFT JOIN shops s ON s.id=r.shop_id "+where+" ORDER BY r.created_at DESC,r.id LIMIT 41 OFFSET ?",...args,(page-1)*40);const merchants=scope==='admin'?await all("SELECT id,name,city,pin FROM shops WHERE status='approved' AND sample=0 ORDER BY name,id LIMIT 200"):[];return {items:rows.slice(0,40),page,hasMore:rows.length>40,merchants}}
 if(method==='POST'&&scope==='account'&&!id){const category=text(body.category,'Category');if(!settings.enabledCategories.includes(category))throw new ApiError(400,'Choose an active category.');const n=await one("SELECT COUNT(*) AS n FROM product_requests WHERE buyer_id=? AND status IN ('open','assigned','offered')",actor);if(Number(n.n)>=10)throw new ApiError(409,'Close existing requests first (limit 10).');const requestId=crypto.randomUUID(),title=text(body.title,'Product name',3,120),details=text(body.details,'Requirements',10,1000),qty=integer(body.quantity,'Quantity',1,10000),postal=pin(body.pin);await db.batch([stmt("INSERT INTO product_requests(id,buyer_id,category,title,details,quantity,pin,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,'open',?,?)",requestId,actor,category,title,details,qty,postal,at,at),audit('product_request.created',requestId)]);return {id:requestId}}
 if(!id)throw new ApiError(404,'Request action not found.');
 const row=await one('SELECT * FROM product_requests WHERE id=?',id);if(!row||scope==='account'&&row.buyer_id!==actor||scope==='seller'&&row.shop_id!==shopId)throw new ApiError(404,'Product request not found.');
 if(method==='GET'&&scope==='seller'&&row.status==='assigned'){
  const page=integer(Number(url.searchParams.get('page')||1),'Page',1,1000),q=(url.searchParams.get('q')||'').trim().slice(0,100);
  if(!settings.enabledCategories.includes(row.category)||!settings.shoppingModes.length)return {items:[],page,hasMore:false};
  const args:any[]=[shopId,row.category,row.quantity,row.quantity,row.pin,...settings.shoppingModes];
  let where="p.shop_id=? AND p.category=? AND p.stock>=? AND p.minimum<=? AND (p.mode!='quick' OR s.pin=?) AND p.mode IN ("+settings.shoppingModes.map(()=>'?').join(',')+") AND p.sample=0 AND p.status='approved' AND s.status='approved'";
  if(q){const value='%'+q.replace(/[\\%_]/g,'\\ const version=integer(body.version,'Request version',1,100000000);')+'%';where+=" AND (p.name LIKE ? ESCAPE '\\' OR p.id LIKE ? ESCAPE '\\')";args.push(value,value)}
  const items=await all("SELECT p.id,p.name,p.size,p.price,p.stock,p.minimum,p.image FROM products p JOIN shops s ON s.id=p.shop_id WHERE "+where+" ORDER BY p.name,p.id LIMIT 21 OFFSET ?",...args,(page-1)*20);
  return {items:items.slice(0,20),page,hasMore:items.length>20};
 }
 if(method!=='PUT')throw new ApiError(404,'Request action not found.');
 const version=integer(body.version,'Request version',1,100000000);if(Number(row.version)!==version)throw new ApiError(409,'Request changed. Refresh.');
 let write;
 if(scope==='admin'&&body.action==='assign'&&['open','assigned'].includes(row.status)){const s=await one("SELECT id FROM shops WHERE id=? AND status='approved' AND sample=0",text(body.shopId,'Seller'));if(!s)throw new ApiError(400,'Choose an approved seller.');write=stmt("UPDATE product_requests SET shop_id=?,status='assigned',updated_at=?,version=version+1 WHERE id=? AND version=? AND status IN ('open','assigned')",s.id,at,id,version)}
 else if(scope==='seller'&&body.action==='offer'&&row.status==='assigned'){const p=await one("SELECT p.*,s.pin AS shop_pin FROM products p JOIN shops s ON s.id=p.shop_id WHERE p.id=? AND p.shop_id=? AND p.status='approved' AND p.sample=0 AND s.status='approved'",text(body.productId,'Product ID'),shopId);if(!p||p.category!==row.category||!productEnabled(settings,p)||Number(p.stock)<Number(row.quantity)||Number(row.quantity)<Number(p.minimum||1)||p.mode==='quick'&&p.shop_pin!==row.pin)throw new ApiError(400,'Choose your eligible published product with sufficient stock, matching category and delivery PIN.');write=stmt("UPDATE product_requests SET product_id=?,response=?,status='offered',updated_at=?,version=version+1 WHERE id=? AND shop_id=? AND version=? AND status='assigned'",p.id,text(body.response,'Seller response',5,500),at,id,shopId,version)}
 else if(scope==='account'&&body.action==='cancel'&&['open','assigned','offered'].includes(row.status))write=stmt("UPDATE product_requests SET status='cancelled',updated_at=?,version=version+1 WHERE id=? AND buyer_id=? AND version=? AND status IN ('open','assigned','offered')",at,id,actor,version);
 else if(scope==='admin'&&body.action==='close'&&['open','assigned','offered'].includes(row.status))write=stmt("UPDATE product_requests SET status='closed',response=?,updated_at=?,version=version+1 WHERE id=? AND version=? AND status IN ('open','assigned','offered')",text(body.response,'Closure reason',5,500),at,id,version);
 else throw new ApiError(409,'This action is not available for the current request.');
 const result=await db.batch([write,audit('product_request.'+String(body.action),id)]);if(!result[0].meta.changes)throw new ApiError(409,'Request changed. Refresh.');return {ok:true}
}
