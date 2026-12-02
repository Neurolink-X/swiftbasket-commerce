import type {DatabaseBinding} from './database';
import {ApiError,text,integer,pin} from './domain';
export async function warehouseOperations(db:DatabaseBinding,shopId:string,actor:string,request:Request,path:string[],body:any){
 const one=(s:string,...a:any[])=>db.prepare(s).bind(...a).first(),all=async(s:string,...a:any[])=>(await db.prepare(s).bind(...a).all()).results||[],stmt=(s:string,...a:any[])=>db.prepare(s).bind(...a),at=()=>new Date().toISOString(),audit=(action:string,id:string)=>stmt('INSERT INTO audit_log(actor_id,action,entity_id,created_at) VALUES(?,?,?,?)',actor,action,id,at()),method=request.method,url=new URL(request.url);
 if(!await one("SELECT id FROM shops WHERE id=? AND status='approved' AND sample=0",shopId))throw new ApiError(403,'Choose an approved real merchant.');
 if(!path.length&&method==='GET'){
  const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000),q=(url.searchParams.get('q')||'').trim().slice(0,100),like='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
  const warehouses=await all('SELECT * FROM warehouses WHERE shop_id=? ORDER BY name,id',shopId);
  const products=await all("SELECT p.id,p.name,p.category,p.stock,p.version,COALESCE((SELECT SUM(ws.quantity) FROM warehouse_stock ws WHERE ws.product_id=p.id),0) AS assigned FROM products p WHERE p.shop_id=? AND p.sample=0 AND p.name LIKE ? ESCAPE '\\' ORDER BY p.name,p.id LIMIT 41 OFFSET ?",shopId,like,(page-1)*40);
  const visible=products.slice(0,40),balances=visible.length?await all('SELECT ws.* FROM warehouse_stock ws WHERE ws.product_id IN ('+visible.map(()=>'?').join(',')+')',...visible.map(p=>p.id)):[];
  return {warehouses,products:visible,balances,page,hasMore:products.length>40};
 }
 if(!path.length&&method==='POST'){
  const id=crypto.randomUUID(),name=text(body.name,'Warehouse name',2,100),postal=pin(body.pin);
  if((await one('SELECT COUNT(*) AS n FROM warehouses WHERE shop_id=?',shopId)).n>=50)throw new ApiError(409,'Maximum 50 warehouse locations per merchant.');
  try{await db.batch([stmt('INSERT INTO warehouses(id,shop_id,name,pin,created_at) VALUES(?,?,?,?,?)',id,shopId,name,postal,at()),audit('warehouse.created',id)])}catch{throw new ApiError(409,'Warehouse name already exists or registration changed.')}return {id};
 }
 if(path[0]==='allocation'&&path.length===1&&method==='POST'){
  const id=text(body.requestId,'Request ID',16,100),warehouseId=text(body.warehouseId,'Warehouse'),productId=text(body.productId,'Product'),quantity=integer(body.quantity,'Assigned quantity',0,100000),version=integer(body.version,'Product version',1,100000000);
  const previous=await one('SELECT * FROM warehouse_moves WHERE id=? AND shop_id=?',id,shopId);if(previous){if(previous.warehouse_id===warehouseId&&previous.product_id===productId&&previous.quantity===quantity&&previous.expected_version===version)return {ok:true,replayed:true};throw new ApiError(409,'Allocation request ID already used.')}
  if(!await one('SELECT id FROM warehouses WHERE id=? AND shop_id=?',warehouseId,shopId)||!await one('SELECT id FROM products WHERE id=? AND shop_id=? AND sample=0',productId,shopId))throw new ApiError(404,'Warehouse or merchant product not found.');
  try{await db.batch([stmt('INSERT INTO warehouse_moves(id,warehouse_id,product_id,shop_id,quantity,expected_version,actor_id,created_at) VALUES(?,?,?,?,?,?,?,?)',id,warehouseId,productId,shopId,quantity,version,actor,at()),audit('warehouse.allocation_changed',productId)])}catch{throw new ApiError(409,'Stock or version changed, or assignment exceeds total stock. Refresh and retry.')}return {ok:true};
 }
 throw new ApiError(404,'Warehouse action not found.');
}
