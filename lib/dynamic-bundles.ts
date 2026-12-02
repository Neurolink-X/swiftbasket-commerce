import type {DatabaseBinding} from './database';
import {ApiError,integer,text} from './domain';
import {bundleLabel,bundleEntries} from './product-bundles';
export async function dynamicBundles(db:DatabaseBinding,actor:string,shopId:string|null,id:string,method:string,body:any){
 const one=async(q:string,...args:any[])=>db.prepare(q).bind(...args).first() as Promise<any>,all=async(q:string,...args:any[])=>((await db.prepare(q).bind(...args).all()).results||[]) as any[],stmt=(q:string,...args:any[])=>db.prepare(q).bind(...args);
 const p=await one('SELECT * FROM products WHERE id=?'+(shopId?' AND shop_id=?':''),id,...(shopId?[shopId]:[]));if(!p||p.sample)throw new ApiError(404,'Merchant listing not found.');
 const existing=await all('SELECT bc.*,c.name,c.stock,c.status FROM bundle_components bc JOIN products c ON c.id=bc.component_id WHERE bc.bundle_id=? ORDER BY c.id',id);
 if(method==='GET')return {components:existing,stock:p.stock,version:p.version,immutable:existing.length>0};
 if(method!=='POST')throw new ApiError(405,'Unsupported operation.');
 if(existing.length||p.stock!==0||!bundleLabel(p.specifications)||await one('SELECT id FROM order_items WHERE product_id=?',id))throw new ApiError(409,'Use a new zero-stock combo listing without order history. Recipes are immutable.');
 const version=integer(body.version,'Version',1,100000000);if(version!==p.version)throw new ApiError(409,'Listing changed. Refresh.');
 if(!Array.isArray(body.components)||body.components.length<1||body.components.length>8)throw new ApiError(400,'Select 1–8 component SKUs.');
 const inputs=body.components.map((c:any)=>({id:text(c.id,'Component SKU',1,100).replace(/^SB-/i,''),quantity:integer(c.quantity,'Units per bundle',1,1000)}));if(new Set(inputs.map((c:any)=>c.id.toLowerCase())).size!==inputs.length)throw new ApiError(400,'Duplicate component.');
 const rows=await all('SELECT * FROM products WHERE shop_id=? AND sample=0 AND status=\'approved\' AND LOWER(id) IN ('+inputs.map(()=>'?').join(',')+')',p.shop_id,...inputs.map((c:any)=>c.id.toLowerCase()));
 if(rows.length!==inputs.length||rows.some(c=>c.id===id||c.category!==p.category||c.mode!==p.mode||bundleLabel(c.specifications)))throw new ApiError(400,'Use approved single SKUs of the same merchant, category and shopping mode.');
 const mapped=inputs.map((c:any)=>({id:rows.find(r=>r.id.toLowerCase()===c.id.toLowerCase()).id,name:rows.find(r=>r.id.toLowerCase()===c.id.toLowerCase()).name,quantity:c.quantity}));
 const declared=bundleEntries(JSON.parse(p.specifications).bundleContents||'');if(declared.length!==mapped.length||mapped.some((c:any)=>!declared.some(d=>d&&d.name===c.name&&d.quantity===c.quantity)))throw new ApiError(400,'Component names and quantities must exactly match the published bundle contents.');
 try{const result=await db.batch([stmt("UPDATE products SET status='pending',version=version+1 WHERE id=? AND version=? AND stock=0 AND NOT EXISTS(SELECT 1 FROM order_items WHERE product_id=?)",id,version,id),...mapped.map((c:any)=>stmt('INSERT INTO bundle_components(bundle_id,component_id,quantity) SELECT ?,?,? FROM products WHERE id=? AND version=? AND status=\'pending\'',id,c.id,c.quantity,id,version+1)),stmt('UPDATE products SET stock=0,version=version+1 WHERE id=? AND version=?',id,version+1),stmt("INSERT INTO audit_log(actor_id,action,entity_id,created_at) SELECT ?,?,?,? WHERE EXISTS(SELECT 1 FROM bundle_components WHERE bundle_id=?)",actor,'bundle.configured',id,new Date().toISOString(),id)]);if(!result[0].meta.changes)throw Error('stale');}catch{throw new ApiError(409,'Component or listing changed. Refresh and retry.')}
 return {ok:true};
}
