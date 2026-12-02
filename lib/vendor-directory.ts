import type {DatabaseBinding} from './database';
import {integer,ApiError} from './domain';
import {bundleTypes} from './product-bundles';
import type {PlatformSettings} from './platform';
const like=(q:string)=>'%'+q.replace(/[\\%_]/g,'\\$&')+'%';
export async function vendorDirectory(db:DatabaseBinding,s:PlatformSettings,url:URL){
 const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000),q=(url.searchParams.get('q')||'').trim().slice(0,100),category=url.searchParams.get('category')||'',postal=url.searchParams.get('pin')||'';
 if(category&&!s.enabledCategories.includes(category))return {items:[],page,hasMore:false};
 if(postal&&!/^[1-9][0-9]{5}$/.test(postal))throw new ApiError(400,'Invalid PIN.');
 const args:any[]=[...s.enabledCategories,...s.shoppingModes];
 let filter="s.status='approved' AND s.sample=0 AND p.status='approved' AND p.sample=0 AND p.category IN ("+s.enabledCategories.map(()=>'?').join(',')+") AND p.mode IN ("+s.shoppingModes.map(()=>'?').join(',')+")";
 if(category){filter+=' AND p.category=?';args.push(category)}
 if(postal){filter+=" AND (p.mode!='quick' OR s.pin=?)";args.push(postal)}else filter+=" AND p.mode!='quick'";
 if(q){filter+=" AND (s.name LIKE ? ESCAPE '\\' OR s.city LIKE ? ESCAPE '\\')";args.push(like(q),like(q))}
 const rows=(await db.prepare('SELECT s.id,s.name,s.city,COUNT(p.id) AS published FROM shops s JOIN products p ON p.shop_id=s.id WHERE '+filter+' GROUP BY s.id,s.name,s.city ORDER BY s.name,s.id LIMIT 25 OFFSET ?').bind(...args,(page-1)*24).all()).results||[];return {items:rows.slice(0,24),page,hasMore:rows.length>24}
}
export async function managementPage(db:DatabaseBinding,url:URL,scope:'shops'|'orders'|'products',shopId?:string){
 const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000),q=(url.searchParams.get('q')||'').trim().slice(0,100),status=url.searchParams.get('status')||'',args:any[]=[];let query:string;
 if(scope==='shops'){query="SELECT s.*,a.email AS owner_email FROM shops s LEFT JOIN accounts a ON a.id=s.owner_id WHERE s.sample=0";if(status){if(!['pending','approved','rejected','suspended'].includes(status))throw new ApiError(400,'Invalid vendor status.');query+=' AND s.status=?';args.push(status)}if(q){query+=" AND (s.name LIKE ? ESCAPE '\\' OR s.city LIKE ? ESCAPE '\\' OR a.email LIKE ? ESCAPE '\\')";args.push(like(q),like(q),like(q))}query+=' ORDER BY s.created_at DESC,s.id'}
 else if(scope==='products'){query='SELECT p.* FROM products p WHERE p.shop_id=?';args.push(shopId);const listing=url.searchParams.get('listing');if(listing){if(!(bundleTypes as readonly string[]).includes(listing))throw new ApiError(400,'Invalid listing type.');if(listing==='Single')query+=" AND p.specifications NOT LIKE '%\"listingType\":%'";else{query+=' AND p.specifications LIKE ?';args.push('%'+JSON.stringify('listingType')+':'+JSON.stringify(listing)+'%')}}if(status){if(!['pending','approved','rejected','archived','low-stock','out-of-stock'].includes(status))throw new ApiError(400,'Invalid product status.');if(status==='low-stock')query+=" AND p.status='approved' AND p.stock>=p.minimum AND p.stock<=5";else if(status==='out-of-stock')query+=" AND p.status='approved' AND p.stock<p.minimum";else{query+=' AND p.status=?';args.push(status)}}if(q){query+=" AND (p.name LIKE ? ESCAPE '\\' OR p.category LIKE ? ESCAPE '\\' OR p.id LIKE ? ESCAPE '\\')";args.push(like(q),like(q),like(q))}query+=' ORDER BY p.created_at DESC,p.id'}
 else {query="SELECT o.id,o.total,o.created_at,o.payment,o.payment_status,GROUP_CONCAT(DISTINCT f.status) AS fulfilment_status FROM orders o JOIN fulfilments f ON f.order_id=o.id WHERE o.status!='draft'";if(status){if(!['placed','accepted','packing','shipped','delivered','cancelled'].includes(status))throw new ApiError(400,'Invalid order status.');query+=' AND EXISTS(SELECT 1 FROM fulfilments sf WHERE sf.order_id=o.id AND sf.status=?)';args.push(status)}const payment=url.searchParams.get('payment')||'';if(payment){if(!['cod','manual_upi','sandbox'].includes(payment))throw new ApiError(400,'Invalid payment method.');query+=' AND o.payment=?';args.push(payment)}if(q){query+=" AND (o.id LIKE ? ESCAPE '\\' OR EXISTS(SELECT 1 FROM order_items i WHERE i.order_id=o.id AND i.name LIKE ? ESCAPE '\\'))";args.push(like(q),like(q))}query+=' GROUP BY o.id ORDER BY o.created_at DESC,o.id'}
 const rows=(await db.prepare(query+' LIMIT 41 OFFSET ?').bind(...args,(page-1)*40).all()).results||[];return {items:rows.slice(0,40),page,hasMore:rows.length>40}
}
