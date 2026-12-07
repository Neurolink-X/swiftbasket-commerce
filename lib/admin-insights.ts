import type {DatabaseBinding} from './database';
import {ApiError,integer} from './domain';
export async function adminInsights(db:DatabaseBinding,url:URL){
 const days=integer(Number(url.searchParams.get('days')||7),'Days',7,30);if(![7,30].includes(days))throw new ApiError(400,'Choose 7 or 30 days.');
 const end=new Date(),start=new Date(end);start.setUTCHours(0,0,0,0);start.setUTCDate(start.getUTCDate()-days+1);const since=start.toISOString();
 const all=async(q:string,...args:any[])=>((await db.prepare(q).bind(...args).all()).results||[]) as any[];
 const [daily,shipments,inventory,recent,customers]=await Promise.all([
 all("SELECT substr(created_at,1,10) AS day,COUNT(*) AS orders,COALESCE(SUM(total),0) AS booked FROM orders WHERE status='placed' AND payment IN ('cod','manual_upi') AND created_at>=? AND created_at<=? GROUP BY substr(created_at,1,10) ORDER BY day",since,end.toISOString()),
 all("SELECT f.status,COUNT(*) AS count FROM fulfilments f JOIN orders o ON o.id=f.order_id WHERE o.status='placed' AND o.payment IN ('cod','manual_upi') AND o.created_at>=? AND o.created_at<=? GROUP BY f.status",since,end.toISOString()),
 all("SELECT (SELECT COUNT(*) FROM shops WHERE sample=0 AND status='approved') AS merchants,(SELECT COUNT(*) FROM shops WHERE sample=0 AND status='pending') AS pending_merchants,(SELECT COUNT(*) FROM products p JOIN shops s ON s.id=p.shop_id WHERE p.sample=0 AND s.sample=0 AND p.status='approved' AND s.status='approved') AS published,(SELECT COUNT(*) FROM products WHERE sample=1) AS samples,(SELECT COUNT(*) FROM products WHERE sample=0 AND status='pending') AS pending_products"),
 all("SELECT id,total,payment,payment_status,created_at FROM orders WHERE status='placed' AND payment IN ('cod','manual_upi') ORDER BY created_at DESC,id LIMIT 6"),
 all("SELECT COUNT(DISTINCT user_id) AS buyers FROM orders WHERE status='placed' AND payment IN ('cod','manual_upi') AND created_at>=? AND created_at<=?",since,end.toISOString())
 ]);
 const points=Array.from({length:days},(_,i)=>{const date=new Date(start);date.setUTCDate(date.getUTCDate()+i);const day=date.toISOString().slice(0,10),v=daily.find(r=>r.day===day);return {day,orders:Number(v?.orders||0),booked:Number(v?.booked||0)}});
 return {days,asOf:end.toISOString(),points,shipments:shipments.map(r=>({status:r.status,count:Number(r.count)})),inventory:inventory[0],buyers:Number(customers[0]?.buyers||0),recent,totals:{orders:points.reduce((n,r)=>n+r.orders,0),booked:points.reduce((n,r)=>n+r.booked,0)}};
}
export async function adminCustomers(db:DatabaseBinding,url:URL){
 const page=integer(Number(url.searchParams.get('page')||1),'Page',1,10000),q=(url.searchParams.get('q')||'').trim().slice(0,100),args:any[]=[];
 let where='1=1';if(q){const like='%'+q.replace(/[\\%_]/g,'\\$&')+'%';where+=" AND (a.name LIKE ? ESCAPE '\\' OR a.email LIKE ? ESCAPE '\\')";args.push(like,like)}
 const rows=((await db.prepare("SELECT a.id,a.name,a.email,a.created_at,a.phone,a.registration_provider,a.last_sign_in_at,a.email_verified_at,a.onboarding_status,a.ordering_restricted,(SELECT COUNT(*) FROM addresses x WHERE x.user_id=a.id) AS saved_addresses,(SELECT COUNT(*) FROM orders o WHERE o.user_id=a.id AND o.status='placed' AND o.payment IN ('cod','manual_upi')) AS orders,(SELECT COUNT(*) FROM tickets t WHERE t.user_id=a.id AND t.status='open') AS open_tickets FROM accounts a WHERE "+where+" ORDER BY a.created_at DESC,a.id LIMIT 41 OFFSET ?").bind(...args,(page-1)*40).all()).results||[]) as any[];
 const since=new Date(Date.now()-86400000).toISOString(),recent=await db.prepare('SELECT COUNT(*) AS n FROM accounts WHERE created_at>=?').bind(since).first();return {page,newLast24h:Number(recent?.n||0),hasMore:rows.length>40,items:rows.slice(0,40).map(({email,phone,...r})=>({...r,emailHint:String(email).replace(/^(.).*?(@.*)$/,'$1***$2'),phoneHint:phone?'•••• '+String(phone).slice(-4):null}))};
}
