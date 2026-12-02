import type {DatabaseBinding} from './database';
import {ApiError,text,integer} from './domain';
export async function procurement(db:DatabaseBinding,shopId:string,actor:string,request:Request,path:string[],body:any){
 const at=()=>new Date().toISOString(),one=(s:string,...a:any[])=>db.prepare(s).bind(...a).first(),all=async(s:string,...a:any[])=>(await db.prepare(s).bind(...a).all()).results||[],stmt=(s:string,...a:any[])=>db.prepare(s).bind(...a),audit=(action:string,id:string)=>stmt('INSERT INTO audit_log(actor_id,action,entity_id,created_at) VALUES(?,?,?,?)',actor,action,id,at()),method=request.method,url=new URL(request.url);
 if(!await one("SELECT id FROM shops WHERE id=? AND status='approved' AND sample=0",shopId))throw new ApiError(403,'Choose an approved real merchant.');
 if(path.length===0&&method==='GET'){
  const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000),q=(url.searchParams.get('q')||'').trim().slice(0,100),like='%'+q.replace(/[\\%_]/g,'\\$&')+'%';
  const suppliers=await all('SELECT * FROM suppliers WHERE shop_id=? ORDER BY name,id LIMIT 200',shopId);
  const products=await all("SELECT id,name,stock,category FROM products WHERE shop_id=? AND sample=0 AND name LIKE ? ESCAPE '\\' ORDER BY name,id LIMIT 100",shopId,like);
  const orders=await all('SELECT po.*,s.name AS supplier_name,p.name AS product_name FROM purchase_orders po JOIN suppliers s ON s.id=po.supplier_id JOIN products p ON p.id=po.product_id WHERE po.shop_id=? ORDER BY po.created_at DESC,po.id LIMIT 41 OFFSET ?',shopId,(page-1)*40);
  return {suppliers,products,orders:orders.slice(0,40),page,hasMore:orders.length>40};
 }
 if(path[0]==='suppliers'&&path.length===1&&method==='POST'){
  const id=crypto.randomUUID(),name=text(body.name,'Supplier name',2,100),contact=body.contact?text(body.contact,'Contact',1,150):'';
  await db.batch([stmt('INSERT INTO suppliers(id,shop_id,name,contact,created_at) VALUES(?,?,?,?,?)',id,shopId,name,contact,at()),audit('supplier.created',id)]);return {id};
 }
 if(path[0]==='orders'&&path.length===1&&method==='POST'){
  const supplierId=text(body.supplierId,'Supplier'),productId=text(body.productId,'Product'),quantity=integer(body.quantity,'Quantity',1,100000),cost=integer(body.unitCost,'Unit cost in paise',0,100000000),id=text(body.requestId,'Purchase request ID',16,100);
  const previous=await one('SELECT * FROM purchase_orders WHERE id=? AND shop_id=?',id,shopId);if(previous){if(previous.supplier_id===supplierId&&previous.product_id===productId&&previous.quantity===quantity&&previous.unit_cost===cost)return {id,replayed:true};throw new ApiError(409,'Purchase request ID was already used.')}
  if(!await one('SELECT id FROM suppliers WHERE id=? AND shop_id=? AND active=1',supplierId,shopId)||!await one('SELECT id FROM products WHERE id=? AND shop_id=? AND sample=0',productId,shopId))throw new ApiError(400,'Select your own supplier and merchant product.');
  try{await db.batch([stmt("INSERT INTO purchase_orders(id,shop_id,supplier_id,product_id,quantity,unit_cost,status,created_at,updated_at) VALUES(?,?,?,?,?,?,'draft',?,?)",id,shopId,supplierId,productId,quantity,cost,at(),at()),audit('purchase.created',id)])}catch{throw new ApiError(409,'Purchase request conflicted. Refresh before retrying.')}return {id};
 }
 if(path[0]==='orders'&&path.length===2&&method==='PUT'){
  const row=await one('SELECT * FROM purchase_orders WHERE id=? AND shop_id=?',path[1],shopId);if(!row)throw new ApiError(404,'Purchase order not found.');
  const status=text(body.status,'Status'),version=integer(body.version,'Version',1,100000000);if(row.status===status)return {ok:true,replayed:true};
  if(row.version!==version)throw new ApiError(409,'Purchase changed. Refresh.');
  const next:Record<string,string[]>={draft:['ordered','cancelled'],ordered:['received','cancelled']};if(!next[row.status]?.includes(status))throw new ApiError(409,'Invalid purchase transition.');
  if(status==='received'&&body.confirmReceived!==true)throw new ApiError(400,'Confirm physical receipt of the full quantity before adding stock.');
  try{const r=await db.batch([stmt('UPDATE purchase_orders SET status=?,version=version+1,updated_at=?,received_at=? WHERE id=? AND shop_id=? AND version=? AND status=?',status,at(),status==='received'?at():null,row.id,shopId,version,row.status),audit('purchase.'+status,row.id)]);if(!r[0].meta.changes)throw new ApiError(409,'Purchase changed. Refresh.')}catch{throw new ApiError(409,'Purchase changed or receipt exceeds supported stock. No stock was added by this attempt.')}
  return {ok:true};
 }
 throw new ApiError(404,'Procurement action not found.');
}
