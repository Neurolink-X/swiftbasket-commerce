import type {DatabaseBinding} from './database';
import {ApiError,integer} from './domain';
const exportsByKind={
 profile:'SELECT id,email,name,created_at,phone,registration_provider,last_sign_in_at,email_verified_at,onboarding_status,ordering_restricted FROM accounts WHERE id=? ORDER BY id',
 addresses:'SELECT id,label,recipient,address,pin,created_at FROM addresses WHERE user_id=? ORDER BY created_at DESC,id',
 orders:"SELECT id,recipient,address,pin,subtotal,delivery,discount,coupon,total,status,payment,payment_status,created_at FROM orders WHERE user_id=? AND status!='draft' ORDER BY created_at DESC,id",
 items:"SELECT i.id,i.order_id,i.product_id,i.name,i.unit_price,i.quantity FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.user_id=? AND o.status!='draft' ORDER BY o.created_at DESC,i.id",
 fulfilments:"SELECT f.id,f.order_id,f.shop_id,f.status,f.carrier,f.tracking_reference,f.updated_at FROM fulfilments f JOIN orders o ON o.id=f.order_id WHERE o.user_id=? AND o.status!='draft' ORDER BY o.created_at DESC,f.id",
 events:"SELECT e.id,e.order_id,e.fulfilment_id,e.status,e.created_at FROM order_events e JOIN orders o ON o.id=e.order_id WHERE o.user_id=? AND o.status!='draft' ORDER BY e.created_at DESC,e.id DESC",
 payments:'SELECT id,order_id,reference,amount,status,note,created_at,reviewed_at FROM payment_claims WHERE user_id=? ORDER BY created_at DESC,id',
 favourites:'SELECT product_id FROM wishlists WHERE user_id=? ORDER BY product_id',
 cart:'SELECT product_id,quantity FROM carts WHERE user_id=? ORDER BY product_id',
 listing_reports:'SELECT id,product_id,product_name,reason,details,status,note,created_at,updated_at FROM listing_reports WHERE reporter_id=? ORDER BY created_at DESC,id',
 product_requests:'SELECT id,category,title,details,quantity,pin,product_id,response,status,created_at,updated_at FROM product_requests WHERE buyer_id=? ORDER BY updated_at DESC,id',
 support_messages:'SELECT m.id,m.ticket_id,m.author_role,m.body,m.resulting_status,m.created_at FROM ticket_messages m JOIN tickets t ON t.id=m.ticket_id WHERE t.user_id=? ORDER BY m.created_at DESC,m.id',
 support:'SELECT id,subject,body,status,reply,created_at FROM tickets WHERE user_id=? ORDER BY created_at DESC,id',
 returns:'SELECT id,order_id,order_item_id,product_name,quantity,kind,reason,status,note,created_at,updated_at FROM return_requests WHERE buyer_id=? ORDER BY created_at DESC,id',
 quotations:'SELECT id,product_id,product_name,quantity,pin,notes,status,unit_price,freight,counter_price,terms,expires_at,created_at,updated_at FROM trade_requests WHERE buyer_id=? ORDER BY created_at DESC,id',
 business:'SELECT name,gstin,billing_address,pin,updated_at FROM business_profiles WHERE user_id=? ORDER BY user_id',
 reviews:'SELECT id,product_id,rating,body,created_at FROM reviews WHERE user_id=? ORDER BY created_at DESC,id'
} as const;
export async function accountRecords(db:DatabaseBinding,id:string,route:string,url:URL){
 const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000);
 const all=async(sql:string,...values:any[])=>((await db.prepare(sql).bind(...values).all()).results||[]) as any[];
 if(route==='account/export'){
  const kind=url.searchParams.get('kind')||'profile';
  if(!Object.prototype.hasOwnProperty.call(exportsByKind,kind))throw new ApiError(400,'Choose a valid export category.');
  const limit=100,rows=await all(exportsByKind[kind as keyof typeof exportsByKind]+' LIMIT ? OFFSET ?',id,limit+1,(page-1)*limit);
  return {category:kind,page,hasMore:rows.length>limit,generatedAt:new Date().toISOString(),records:rows.slice(0,limit)};
 }
 const limit=20;
 const rows=await all("SELECT 'order' AS kind,CAST(e.id AS text) AS id,e.order_id AS target,e.status AS status,e.created_at AS at FROM order_events e JOIN orders o ON o.id=e.order_id WHERE o.user_id=? AND o.status!='draft' UNION ALL SELECT 'payment',p.id,p.order_id,p.status,COALESCE(p.reviewed_at,p.created_at) FROM payment_claims p WHERE p.user_id=? UNION ALL SELECT 'return',r.id,r.order_id,r.status,r.updated_at FROM return_requests r WHERE r.buyer_id=? UNION ALL SELECT 'support',t.id,t.id,t.status,COALESCE((SELECT MAX(m.created_at) FROM ticket_messages m WHERE m.ticket_id=t.id),t.created_at) FROM tickets t WHERE t.user_id=? UNION ALL SELECT 'product_request',r.id,r.id,r.status,r.updated_at FROM product_requests r WHERE r.buyer_id=? ORDER BY at DESC,kind,id DESC LIMIT ? OFFSET ?",id,id,id,id,id,limit+1,(page-1)*limit);
 return {items:rows.slice(0,limit),page,hasMore:rows.length>limit};
}
