import {platformStorefront} from '../lib/platform-storefront';
import {test,beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleCommerce} from '../lib/commerce';
import {ApiError} from '../lib/domain';
let sql:DatabaseSync,db:any;
const owner={userId:'owner',email:'owner@example.test',displayName:'Owner'},seller={userId:'seller',email:'seller@example.test',displayName:'Seller'},buyer={userId:'buyer',email:'buyer@example.test',displayName:'Buyer'},other={userId:'other',email:'other@example.test',displayName:'Other'};
function binding(database:DatabaseSync){const prepare=(query:string)=>{let args:any[]=[];return {bind(...values:any[]){args=values;return this},async first(){return database.prepare(query).get(...args)||null},async all(){return {results:database.prepare(query).all(...args)}},async run(){const r=database.prepare(query).run(...args);return {success:true,meta:{changes:Number(r.changes)}}},execute(){const r=database.prepare(query).run(...args);return {success:true,meta:{changes:Number(r.changes)}}}}};return {prepare,async batch(writes:any[]){database.exec('BEGIN IMMEDIATE');try{const r=writes.map(w=>w.execute());database.exec('COMMIT');return r}catch(e){database.exec('ROLLBACK');throw e}}}}
async function call(path:string,method='GET',body:any={},identity:any=owner,extra:any={}){return handleCommerce(new Request('https://commerce.test/api/'+path,{method,headers:method==='GET'?{}:{origin:'https://commerce.test','content-type':'application/json',...extra},body:method==='GET'?undefined:JSON.stringify(body)}),path.split('?')[0].split('/'),{db,identity,ownerEmail:owner.email,manualUpiEnabled:true}) as Promise<any>}
async function denied(fn:()=>Promise<unknown>,status:number){await assert.rejects(fn,(e:any)=>e instanceof ApiError&&e.status===status)}
const scalar=(query:string)=>(sql.prepare(query).get() as any).n;
async function registerAndApprove(actor=seller){await call('seller/register','POST',{name:'Test shop',phone:'9999999999',city:'Noida',pin:'201301'},actor);const s:any=sql.prepare('SELECT * FROM shops WHERE owner_id=?').get(actor.userId);await call('admin/shops/'+s.id,'PUT',{status:'approved'});return s.id}
const productBody={name:'Test product',category:'Groceries',description:'Fresh illustrative grocery product',size:'500 g',price:20000,mrp:25000,stock:3,image:'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578',mode:'quick'};
async function product(actor=seller,overrides:any={}){const p=await call('seller/products','POST',{...productBody,...overrides},actor);await call('admin/products/'+p.id,'PUT',{status:'approved',version:1});return p.id}
async function cart(id:string,n:number,actor=buyer){return call('cart','PUT',{productId:id,quantity:n},actor)}
async function checkout(actor=buyer,key=crypto.randomUUID(),overrides:any={}){const q=await call('checkout/quote','POST',{},actor);return call('checkout','POST',{idempotencyKey:key,recipient:'Test Buyer',address:'123 Example Street',pin:'201301',expectedTotal:q.total,...overrides},actor)}
beforeEach(()=>{sql?.close();sql=new DatabaseSync(':memory:');sql.exec('PRAGMA foreign_keys=ON');sql.exec(readFileSync('drizzle/0000_flowery_violations.sql','utf8'));sql.exec(readFileSync('drizzle/0001_open_klaw.sql','utf8'));sql.exec(readFileSync('supabase/platform.sql','utf8').split('ALTER TABLE')[0].replace('swiftbasket.',''));sql.exec(readFileSync('db/product-specifications.sqlite.sql','utf8'));sql.exec(readFileSync('db/advanced-trade.sqlite.sql','utf8'));sql.exec(readFileSync('db/order-operations.sqlite.sql','utf8'));sql.exec(readFileSync('db/catalogue-operations.sqlite.sql','utf8'));sql.exec(readFileSync('db/procurement.sqlite.sql','utf8'));db=binding(sql)});
test('anonymous writes, non-owner admin and cross-origin writes are blocked',async()=>{await denied(()=>call('cart','PUT',{productId:'x',quantity:1},null),401);await denied(()=>call('admin/dashboard','GET',{},buyer),403);await denied(()=>call('seller/register','POST',{},buyer,{origin:'https://evil.test'}),403);assert.equal(scalar('SELECT COUNT(*) n FROM shops'),0)});
test('admin sample seed is idempotent and product search/filter/sort are database-backed',async()=>{await call('admin/seed','POST');await call('admin/seed','POST');assert.equal(scalar('SELECT COUNT(*) n FROM products'),40);assert.equal((await call('products?category=Groceries')).products.length,4);const search=await call('products?q=headphones');assert.equal(search.products.length,1);const sorted=(await call('products?sort=low')).products;assert.ok(sorted[0].price<=sorted[1].price)});
test('shop and product approval gates publishing and editing forces re-review',async()=>{await call('seller/register','POST',{name:'Test shop',phone:'9999999999',city:'Noida',pin:'201301'},seller);await denied(()=>call('seller/products','POST',productBody,seller),403);const shopId=(sql.prepare('SELECT id FROM shops').get() as any).id;await call('admin/shops/'+shopId,'PUT',{status:'approved'});const p=await call('seller/products','POST',productBody,seller);assert.equal((await call('products')).total,0);await call('admin/products/'+p.id,'PUT',{status:'approved',version:1});assert.equal((await call('products')).total,1);await call('seller/products/'+p.id,'PUT',{...productBody,version:2},seller);assert.equal((await call('products')).total,0)});
test('shopkeepers cannot edit another shop or view customer orders',async()=>{await registerAndApprove();const p=await product();await registerAndApprove(other);await denied(()=>call('seller/stock/'+p,'PUT',{stock:100,version:2},other),409);await cart(p,1);const o=await checkout();assert.equal((await call('orders','GET',{},other)).orders.length,0);await denied(()=>call('orders/'+o.id+'/cancel','POST',{},other),404);const fid=(sql.prepare('SELECT id FROM fulfilments').get() as any).id;await denied(()=>call('seller/fulfilments/'+fid,'PUT',{status:'accepted'},other),404)});
test('checkout rejects quantity and total tampering and enforces quick-delivery PIN',async()=>{await registerAndApprove();const p=await product();await denied(()=>cart(p,-1),400);await denied(()=>cart(p,1.1),400);await denied(()=>cart(p,4),409);await cart(p,2);await denied(()=>checkout(buyer,crypto.randomUUID(),{expectedTotal:1}),409);await denied(()=>checkout(buyer,crypto.randomUUID(),{pin:'201302'}),409);assert.equal(scalar('SELECT COUNT(*) n FROM orders'),0);assert.equal(scalar('SELECT stock n FROM products'),3)});
test('checkout atomically reserves stock and replay is idempotent even after basket is cleared',async()=>{await registerAndApprove();const p=await product();await cart(p,2);const key=crypto.randomUUID();const o=await checkout(buyer,key);assert.equal(scalar('SELECT stock n FROM products'),1);assert.equal(scalar('SELECT COUNT(*) n FROM carts'),0);const retry=await call('checkout','POST',{idempotencyKey:key,recipient:'Test Buyer',address:'123 Example Street',pin:'201301',expectedTotal:o.total},buyer);assert.equal(retry.id,o.id);assert.equal(retry.replayed,true);assert.equal(scalar('SELECT COUNT(*) n FROM orders'),1);await denied(()=>call('checkout','POST',{idempotencyKey:key,recipient:'Different Buyer',address:'123 Example Street',pin:'201301',expectedTotal:o.total},buyer),409)});
test('competing checkouts cannot oversell the last item',async()=>{await registerAndApprove();const p=await product(seller,{stock:1});await cart(p,1,buyer);await cart(p,1,other);const results=await Promise.allSettled([checkout(buyer),checkout(other)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(scalar('SELECT stock n FROM products'),0);assert.equal(scalar('SELECT COUNT(*) n FROM orders'),1);assert.equal(scalar('SELECT COUNT(*) n FROM order_items'),1)});
test('multi-shop checkout rolls back all reservations if any item becomes unavailable',async()=>{await registerAndApprove();const p=await product();await registerAndApprove(other);const p2=await product(other);await cart(p,1);await cart(p2,1);let triggered=false;const original=db.batch;db.batch=async(writes:any[])=>{if(!triggered){triggered=true;sql.prepare('UPDATE products SET stock=0 WHERE id=?').run(p2)}return original(writes)};await denied(()=>checkout(),409);assert.equal(scalar('SELECT COUNT(*) n FROM orders'),0);assert.equal(scalar('SELECT COUNT(*) n FROM fulfilments'),0);assert.equal((sql.prepare('SELECT stock FROM products WHERE id=?').get(p) as any).stock,3);assert.equal(scalar('SELECT COUNT(*) n FROM carts'),2)});
test('cancellation restores stock exactly once and validates ownership',async()=>{await registerAndApprove();const p=await product();await cart(p,2);const o=await checkout();await call('orders/'+o.id+'/cancel','POST',{},buyer);assert.equal(scalar('SELECT stock n FROM products'),3);await denied(()=>call('orders/'+o.id+'/cancel','POST',{},buyer),409);assert.equal(scalar('SELECT stock n FROM products'),3);assert.equal((await call('orders','GET',{},buyer)).orders[0].fulfilments[0].status,'cancelled')});
test('state machine blocks skips, shipped cancellation and unverified reviews',async()=>{await registerAndApprove();const p=await product();await cart(p,1);const o=await checkout(),fid=(sql.prepare('SELECT id FROM fulfilments').get() as any).id;await denied(()=>call('seller/fulfilments/'+fid,'PUT',{status:'delivered'},seller),409);await denied(()=>call('reviews','POST',{productId:p,rating:5,body:'Great product'},buyer),403);for(const status of ['accepted','packing','shipped'])await call('seller/fulfilments/'+fid,'PUT',{status},seller);await denied(()=>call('orders/'+o.id+'/cancel','POST',{},buyer),409);await call('seller/fulfilments/'+fid,'PUT',{status:'delivered'},seller);await call('reviews','POST',{productId:p,rating:5,body:'Great product'},buyer);assert.equal(scalar('SELECT COUNT(*) n FROM reviews'),1);assert.equal((await call('products/'+p)).reviews[0].rating,5);assert.equal((await call('orders','GET',{},buyer)).orders[0].events.length,5)});
test('optimistic inventory versions prevent lost stock updates after checkout',async()=>{await registerAndApprove();const p=await product();await cart(p,1);await checkout();await denied(()=>call('seller/stock/'+p,'PUT',{stock:100,version:2},seller),409);await call('seller/stock/'+p,'PUT',{stock:10,version:3},seller);assert.equal(scalar('SELECT stock n FROM products'),10)});
test('coupons enforce minimum, active state and server discount calculations',async()=>{await registerAndApprove();const p=await product(seller,{price:60000,mrp:65000});await cart(p,1);await call('admin/coupons','POST',{code:'SAVE50',amount:5000,minimum:49900,active:true});const q=await call('checkout/quote','POST',{coupon:'SAVE50'},buyer);assert.equal(q.total,55000);const o=await call('checkout','POST',{idempotencyKey:crypto.randomUUID(),recipient:'Test Buyer',address:'123 Example Street',pin:'201301',expectedTotal:55000,coupon:'SAVE50'},buyer);assert.equal(o.total,55000);await call('admin/coupons','POST',{code:'SAVE50',amount:5000,minimum:49900,active:false});await cart(p,1);await denied(()=>call('checkout/quote','POST',{coupon:'SAVE50'},buyer),400)});
test('addresses and support conversations are private to their owner',async()=>{const a=await call('addresses','POST',{label:'Home',recipient:'Test User',address:'123 Example Street',pin:'201301'},buyer);await call('addresses/'+a.id,'DELETE',{},other);assert.equal((await call('addresses','GET',{},buyer)).addresses.length,1);assert.equal((await call('addresses','GET',{},other)).addresses.length,0);const t=await call('tickets','POST',{subject:'Need help',body:'This is a test support request'},buyer);assert.equal((await call('tickets','GET',{},other)).tickets.length,0);await denied(()=>call('admin/tickets/'+t.id,'PUT',{reply:'I am not admin'},other),403);await call('admin/tickets/'+t.id,'PUT',{reply:'We can help with this request'});assert.equal((await call('tickets','GET',{},buyer)).tickets[0].status,'resolved')});
test('manual UPI creates pending instructions and sample/gateway payments fail closed',async()=>{await registerAndApprove();const p=await product();await cart(p,1);await denied(()=>checkout(buyer,crypto.randomUUID(),{paymentMethod:'gateway'}),503);const o=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'manual_upi'});assert.equal(o.payment.status,'pending');assert.equal(o.payment.upiId,'arjunchaurasiya1254-2@oksbi');assert.equal(new URL(o.payment.upiUrl).searchParams.get('am'),'235.00');assert.equal(scalar("SELECT COUNT(*) n FROM payment_claims"),0);await call('admin/seed','POST');await cart('sample-1',1);await denied(()=>checkout(buyer,crypto.randomUUID(),{paymentMethod:'manual_upi'}),400)});
test('only owner can verify exact bank receipt and sellers cannot fulfil before verification',async()=>{await registerAndApprove();const p=await product();await cart(p,1);const o=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'manual_upi'}),fid=(sql.prepare('SELECT id FROM fulfilments').get() as any).id;await assert.rejects(()=>call('seller/fulfilments/'+fid,'PUT',{status:'accepted'},seller));await denied(()=>call('orders/'+o.id+'/payment','POST',{reference:'123456789012'},other),404);const c=await call('orders/'+o.id+'/payment','POST',{reference:'123456789012'},buyer);assert.equal((await call('orders/'+o.id+'/payment','GET',{},buyer)).payment.status,'submitted');await denied(()=>call('admin/payments/'+c.id,'PUT',{decision:'verified',confirmedInBank:true,receivedAmount:o.total},seller),403);await denied(()=>call('admin/payments/'+c.id,'PUT',{decision:'verified',confirmedInBank:false,receivedAmount:o.total}),400);await denied(()=>call('admin/payments/'+c.id,'PUT',{decision:'verified',confirmedInBank:true,receivedAmount:1}),400);await call('admin/payments/'+c.id,'PUT',{decision:'verified',confirmedInBank:true,receivedAmount:o.total});await call('seller/fulfilments/'+fid,'PUT',{status:'accepted'},seller);await denied(()=>call('admin/payments/'+c.id,'PUT',{decision:'rejected',note:'Try again'}),409);await call('orders/'+o.id+'/cancel','POST',{},buyer);assert.equal((sql.prepare('SELECT payment_status FROM orders WHERE id=?').get(o.id) as any).payment_status,'refund_required')});
test('payment references cannot be reused and rejection needs a fresh reference',async()=>{await registerAndApprove();const p=await product();await cart(p,1);const o=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'manual_upi'});await denied(()=>call('orders/'+o.id+'/payment','POST',{reference:'bad-ref'},buyer),400);const c=await call('orders/'+o.id+'/payment','POST',{reference:'123456789012'},buyer);await denied(()=>call('orders/'+o.id+'/payment','POST',{reference:'999999999999'},buyer),409);await call('admin/payments/'+c.id,'PUT',{decision:'rejected',note:'Not received in bank statement'});await denied(()=>call('orders/'+o.id+'/payment','POST',{reference:'123456789012'},buyer),409);await call('orders/'+o.id+'/payment','POST',{reference:'999999999999'},buyer);assert.equal(scalar('SELECT COUNT(*) n FROM payment_claims'),2)});
test('unsubmitted QR orders expire and return stock without cancelling submitted claims',async()=>{await registerAndApprove();const p=await product();await cart(p,1);const o=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'manual_upi'});sql.prepare("UPDATE orders SET payment_due_at='2000-01-01T00:00:00.000Z' WHERE id=?").run(o.id);await call('products');assert.equal(scalar('SELECT stock n FROM products'),3);assert.equal((sql.prepare('SELECT payment_status FROM orders WHERE id=?').get(o.id) as any).payment_status,'expired');await denied(()=>call('orders/'+o.id+'/payment','POST',{reference:'123456789012'},buyer),409);await cart(p,1);const o2=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'manual_upi'});await call('orders/'+o2.id+'/payment','POST',{reference:'222222222222'},buyer);sql.prepare("UPDATE orders SET payment_due_at='2000-01-01T00:00:00.000Z' WHERE id=?").run(o2.id);await call('products');assert.equal(scalar('SELECT stock n FROM products'),2);assert.equal((sql.prepare('SELECT payment_status FROM orders WHERE id=?').get(o2.id) as any).payment_status,'submitted')});
test('launch policy is COD-only unless a server-side UPI switch is explicitly enabled',async()=>{await registerAndApprove();const p=await product();await cart(p,1);await denied(()=>handleCommerce(new Request('https://commerce.test/api/checkout',{method:'POST',headers:{origin:'https://commerce.test','content-type':'application/json'},body:JSON.stringify({paymentMethod:'manual_upi'})}),['checkout'],{db,identity:buyer,ownerEmail:owner.email}),503)});
test('COD cannot be marked collected before delivery or by a customer',async()=>{await registerAndApprove();const p=await product();await cart(p,1);const o=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'cod'}),fid=(sql.prepare('SELECT id FROM fulfilments').get() as any).id;assert.equal(o.payment,null);await denied(()=>call('admin/orders/'+o.id+'/cod','POST',{cashReceived:true,receivedAmount:o.total},buyer),403);await denied(()=>call('admin/orders/'+o.id+'/cod','POST',{cashReceived:true,receivedAmount:o.total}),409);for(const status of ['accepted','packing','shipped','delivered'])await call('seller/fulfilments/'+fid,'PUT',{status},seller);await denied(()=>call('admin/orders/'+o.id+'/cod','POST',{cashReceived:true,receivedAmount:1}),400);await call('admin/orders/'+o.id+'/cod','POST',{cashReceived:true,receivedAmount:o.total});assert.equal((sql.prepare('SELECT payment_status FROM orders WHERE id=?').get(o.id) as any).payment_status,'collected');await denied(()=>call('admin/orders/'+o.id+'/cod','POST',{cashReceived:true,receivedAmount:o.total}),409)});

test('bank-confirmed payment after cancellation requires a refund instead of fulfilment',async()=>{await registerAndApprove();const p=await product();await cart(p,1);const o=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'manual_upi'});const c=await call('orders/'+o.id+'/payment','POST',{reference:'777777777777'},buyer);await call('orders/'+o.id+'/cancel','POST',{},buyer);await call('admin/payments/'+c.id,'PUT',{decision:'verified',confirmedInBank:true,receivedAmount:o.total});assert.equal((sql.prepare('SELECT payment_status FROM orders WHERE id=?').get(o.id) as any).payment_status,'refund_required')});
test('delivery PIN, stock and price filters constrain quick goods without hiding marketplace products',async()=>{await registerAndApprove();await product();await product(seller,{name:'Marketplace item',mode:'shop',price:40000,mrp:45000});assert.equal((await call('products?pin=201302')).total,1);assert.equal((await call('products?mode=quick&pin=201302')).total,0);assert.equal((await call('products?minPrice=30000&maxPrice=45000&inStock=true')).total,1);await denied(()=>call('products?pin=bad'),400);await denied(()=>call('products?minPrice=50000&maxPrice=10000'),400)});
test('buy-again is private and uses current approved product prices',async()=>{await registerAndApprove();const id=await product();await cart(id,1);await checkout();assert.equal((await call('buy-again','GET',{},buyer)).items[0].id,id);assert.equal((await call('buy-again','GET',{},other)).items.length,0);await denied(()=>call('buy-again','GET',{},null),401);sql.prepare('UPDATE products SET price=21000 WHERE id=?').run(id);assert.equal((await call('buy-again','GET',{},buyer)).items[0].price,21000);sql.prepare("UPDATE products SET status='archived' WHERE id=?").run(id);assert.equal((await call('buy-again','GET',{},buyer)).items.length,0)});

test('only owner can configure industries; disabled categories fail closed without deleting history',async()=>{await call('admin/seed','POST');const initial=(await call('platform')).settings;await cart('sample-1',1);const o=await checkout();await cart('sample-1',1);await denied(()=>call('admin/platform','PUT',{...initial,mode:'single',industry:'fashion',enabledCategories:['Fashion'],shoppingModes:['shop']},buyer),403);const saved=await call('admin/platform','PUT',{...initial,mode:'single',industry:'fashion',brandName:'Arjun Clothing',enabledCategories:['Fashion'],shoppingModes:['shop']});assert.equal(saved.settings.version,1);assert.equal((await call('products')).total,6);await denied(()=>call('products/sample-1'),404);await denied(()=>cart('sample-1',1),409);await denied(()=>call('checkout/quote','POST',{},buyer),409);assert.equal((await call('orders','GET',{},buyer)).orders[0].id,o.id);assert.equal(scalar('SELECT COUNT(*) n FROM products'),40);await denied(()=>call('admin/platform','PUT',initial),409);await call('cart','PUT',{productId:'sample-1',quantity:0},buyer);assert.equal((await call('cart','GET',{},buyer)).items.length,0)});
test('packaging industry supports new products and reversible service selection',async()=>{const initial=(await call('platform')).settings;await denied(()=>call('admin/platform','PUT',{...initial,enabledCategories:[]}),400);await denied(()=>call('admin/platform','PUT',{...initial,shoppingModes:[]}),400);await denied(()=>call('admin/platform','PUT',{...initial,accent:'red;display:none'}),400);await denied(()=>call('admin/platform','PUT',{...initial,mode:'single',industry:'fashion',enabledCategories:['Beauty']}),400);await registerAndApprove();const configured=await call('admin/platform','PUT',{...initial,mode:'single',industry:'packaging',enabledCategories:['Corrugated boxes','Packaging supplies','Disposable plates'],shoppingModes:['shop']});await denied(()=>product(),409);await product(seller,{name:'Five ply corrugated box',category:'Corrugated boxes',mode:'shop',size:'30 × 20 × 15 cm · 5 ply'});assert.equal((await call('products')).total,1);await call('admin/platform','PUT',{...initial,version:configured.settings.version,enabledCategories:[...initial.enabledCategories,'Corrugated boxes']});assert.equal((await call('products')).total,1)});

test('dedicated storefront branding is escaped and unrelated department sections are removed',async()=>{const settings=(await call('platform')).settings;const html=platformStorefront({...settings,mode:'single',industry:'packaging',brandName:'Box <script>alert(1)</script>',headline:'Custom boxes',tagline:'Packaging for shops',enabledCategories:['Corrugated boxes'],shoppingModes:['shop']});assert.ok(!html.includes('<script>alert(1)</script>'));assert.ok(html.includes('Box &lt;script&gt;'));assert.ok(html.includes('data-collection-products="Corrugated boxes"'));assert.ok(!html.includes('data-collection-products="Fashion"'));assert.ok(html.includes('<title>Box &lt;script&gt;alert(1)&lt;/script&gt; — Custom boxes</title>'))});


test('gifts and jewellery can be published as dedicated stores and switched back without deleting inventory',async()=>{
 const initial=(await call('platform')).settings;await registerAndApprove();
 let next=(await call('admin/platform','PUT',{...initial,mode:'single',industry:'gifts',brandName:'Gift Atelier',enabledCategories:['Gifts','Personalised gifts'],shoppingModes:['shop']})).settings;
 await product(seller,{name:'Gift box',category:'Gifts',mode:'shop',size:'1 box'});
 await denied(()=>product(seller,{name:'Silver ring',category:'Jewellery',mode:'shop'}),409);
 assert.equal((await call('products')).total,1);
 next=(await call('admin/platform','PUT',{...next,industry:'jewellery',brandName:'Fine Jewellery',enabledCategories:['Jewellery','Watches & accessories'],shoppingModes:['shop']})).settings;
 assert.equal((await call('products')).total,0);
 await product(seller,{name:'Silver ring',category:'Jewellery',mode:'shop',size:'Size 12'});
 assert.equal((await call('products')).total,1);
 const html=platformStorefront(next);
 assert.ok(html.includes('data-industry="jewellery"'));
 assert.ok(html.includes('About Fine Jewellery'));
 assert.ok(html.includes('id="shop-now"'));
 assert.ok(html.includes('class="mode-nav" hidden'));
 assert.ok(!html.includes('data-collection-products="Gifts"'));
 assert.ok(!html.includes('Fresh essentials.<br>More possibilities.'));
 await call('admin/platform','PUT',{...next,mode:'multi',enabledCategories:['Gifts','Jewellery'],shoppingModes:['shop']});
 assert.equal((await call('products')).total,2);
 assert.equal(scalar('SELECT COUNT(*) n FROM products'),2);
});

test('industry layouts prioritize the appropriate catalogue and keep the shared commerce controls',async()=>{
 const {industries}=await import('../lib/platform');
 const initial=(await call('platform')).settings;
 for(const [industry,preset] of Object.entries(industries)){
  const html=platformStorefront({...initial,mode:'single',industry:industry as keyof typeof industries,enabledCategories:preset.categories,shoppingModes:[industry==='grocery'?'quick':'shop']});
  assert.ok(html.includes('data-layout="'));assert.ok(html.includes('industry-guide'));
  assert.ok(html.indexOf('id="shelves"')<html.indexOf('class="collection-sections"'));
  for(const id of ['cart-dialog','checkout-form','product-dialog','search','mobile-cart','shop-now'])assert.ok(html.includes('id="'+id+'"'),industry+' missing '+id);
  assert.ok(!html.includes('Search for milk, headphones'));
  assert.ok(html.includes('/brand-icon.svg'));
 }
 const multi=platformStorefront(initial);assert.ok(multi.includes('data-layout="market"'));assert.ok(multi.includes('data-mode="quick"'));assert.ok(multi.includes('data-mode="shop"'));
});
test('catalogue searches product specifications and description, not only product names',async()=>{
 await registerAndApprove();
 const initial=(await call('platform')).settings;
 await call('admin/platform','PUT',{...initial,mode:'single',industry:'packaging',enabledCategories:['Corrugated boxes'],shoppingModes:['shop']});
 await product(seller,{name:'Shipping carton',category:'Corrugated boxes',mode:'shop',size:'30 cm · 5 ply',description:'Heavy duty kraft board'});
 assert.equal((await call('products?q=5%20ply')).total,1);
 assert.equal((await call('products?q=kraft')).total,1);
});

test('selected-sector settings are authoritative and reversible across catalogue, favourites, cart and orders',async()=>{
 const initial=(await call('platform')).settings;await registerAndApprove();
 const first=(await call('admin/platform','PUT',{...initial,mode:'selected',industry:'packaging',selectedSectors:['packaging','gifts'],enabledCategories:['Corrugated boxes','Gifts'],shoppingModes:['shop'],headline:'Boxes and gifts',tagline:'Packaging and gifting essentials.'})).settings;
 await denied(()=>call('admin/platform','PUT',{...first,enabledCategories:['Jewellery']}),400);
 await denied(()=>call('admin/platform','PUT',{...first,selectedSectors:[]}),400);
 await denied(()=>call('admin/platform','PUT',{...first,industry:'beauty'}),400);
 const box=await product(seller,{name:'Five ply carton',category:'Corrugated boxes',mode:'shop',size:'5 ply'});
 const gift=await product(seller,{name:'Birthday gift',category:'Gifts',mode:'shop'});
 await denied(()=>product(seller,{category:'Disposable plates',mode:'shop'}),409);
 await call('wishlist','PUT',{productId:gift,saved:true},buyer);
 await cart(gift,1);
 const q=await call('checkout/quote','POST',{},buyer);
 assert.equal(q.configurationVersion,first.version);
 const order=await checkout();
 const html=platformStorefront(first);
 assert.ok(html.includes('data-store-type="selected"'));assert.ok(html.includes('data-collection-products="Corrugated boxes"'));assert.ok(html.includes('data-collection-products="Gifts"'));assert.ok(!html.includes('data-collection-products="Fashion"'));
 const only=(await call('admin/platform','PUT',{...first,selectedSectors:['packaging'],enabledCategories:['Corrugated boxes'],headline:'Corrugated boxes'})).settings;
 const dedicated=platformStorefront(only);
 assert.ok(dedicated.includes('data-layout="trade"'));assert.ok(dedicated.includes('Compare corrugated boxes'));assert.ok(!dedicated.includes('data-collection-products="Gifts"'));
 assert.equal((await call('products')).total,1);assert.equal((await call('products')).products[0].id,box);
 await denied(()=>call('products/'+gift),404);await denied(()=>call('wishlist','PUT',{productId:gift,saved:true},buyer),404);
 assert.equal((await call('wishlist','GET',{},buyer)).items.length,0);
 assert.equal((await call('orders','GET',{},buyer)).orders[0].id,order.id);
 await cart(box,1);await denied(()=>call('checkout','POST',{idempotencyKey:crypto.randomUUID(),recipient:'Test Buyer',address:'123 Example Street',pin:'201301',expectedTotal:q.total,configurationVersion:first.version},buyer),409);
 await call('admin/platform','PUT',{...first,version:only.version});
 assert.equal((await call('products')).total,2);assert.equal((await call('wishlist','GET',{},buyer)).items.length,1);
});

test('packaging MOQ, bulk tier, SKU specifications and variant stock are enforced',async()=>{
 await registerAndApprove();const initial=(await call('platform')).settings;
 await call('admin/platform','PUT',{...initial,mode:'single',industry:'packaging',enabledCategories:['Corrugated boxes'],shoppingModes:['shop']});
 const input={category:'Corrugated boxes',mode:'shop',name:'Shipping carton',stock:200,price:2000,mrp:2500,minimum:10,bulkMin:50,bulkPrice:1500,variantGroup:'carton',specifications:{ply:'5',length:'30',material:'Kraft'}};
 const id=await product(seller,input);const other=await product(seller,{...input,name:'Large shipping carton',size:'Large',stock:100,specifications:{ply:'7'}});
 await denied(()=>product(seller,{...input,bulkPrice:3000}),400);await denied(()=>product(seller,{...input,specifications:{purity:'22K'}}),400);
 await denied(()=>cart(id,9),409);await cart(id,50);const q=await call('checkout/quote','POST',{},buyer);assert.equal(q.subtotal,75000);assert.equal(q.items[0].price,1500);
 assert.equal((await call('products/'+id)).variants[0].id,other);assert.equal((await call('products?q=Kraft')).total,1);
 const o=await checkout();assert.equal(o.total,75000);assert.equal(scalar('SELECT SUM(stock) n FROM products'),250);
 assert.equal(scalar('SELECT unit_price n FROM order_items'),1500);
});

test('three wholesale slabs and private negotiated quotations',async()=>{
 await registerAndApprove();const initial=(await call('platform')).settings;await call('admin/platform','PUT',{...initial,mode:'single',industry:'packaging',enabledCategories:['Corrugated boxes'],shoppingModes:['shop']});
 const input={category:'Corrugated boxes',mode:'shop',name:'Bulk carton',stock:500,price:2000,mrp:2500,minimum:10,bulkMin:50,bulkPrice:1800,bulkMin2:100,bulkPrice2:1500,bulkMin3:200,bulkPrice3:1200};
 const id=await product(seller,input);await denied(()=>product(seller,{...input,bulkMin3:90}),400);
 await cart(id,200);assert.equal((await call('checkout/quote','POST',{},buyer)).subtotal,240000);await checkout();assert.equal(scalar('SELECT unit_price n FROM order_items'),1200);
 const r=await call('rfqs','POST',{productId:id,quantity:1500,pin:'201301',notes:'Printed carton'},buyer);assert.equal((await call('rfqs','GET',{},other)).requests.length,0);
 await denied(()=>call('rfqs/'+r.id,'PUT',{version:1,action:'accept'},other),404);
 await call('seller/rfqs/'+r.id,'PUT',{version:1,unitPrice:1100,freight:5000,validDays:7,terms:'Inclusive price; delivery in 10 days'},seller);
 await call('rfqs/'+r.id,'PUT',{version:2,action:'counter',unitPrice:1050},buyer);
 await denied(()=>call('rfqs/'+r.id,'PUT',{version:2,action:'accept'},buyer),409);
 await call('seller/rfqs/'+r.id,'PUT',{version:3,unitPrice:1050,freight:5000,validDays:7,terms:'Revised inclusive quote'},seller);
 await call('rfqs/'+r.id,'PUT',{version:4,action:'accept'},buyer);assert.equal((await call('rfqs','GET',{},buyer)).requests[0].status,'accepted');assert.equal(scalar('SELECT stock n FROM products'),300);
 await call('business-profile','PUT',{name:'Example Pvt Ltd',gstin:'',billingAddress:'123 Example Road',pin:'201301'},buyer);assert.equal((await call('business-profile','GET',{},buyer)).profile.name,'Example Pvt Ltd');assert.equal((await call('business-profile','GET',{},other)).profile,null);
});

test('storefront advertises only active real coupons and admin can edit merchant SKUs',async()=>{
 await registerAndApprove();const initial=(await call('platform')).settings;
 await call('admin/platform','PUT',{...initial,mode:'single',industry:'fashion',enabledCategories:['Fashion'],shoppingModes:['shop']});
 const input={category:'Fashion',mode:'shop',name:'Cotton shirt',description:'A cotton shirt with regular fit',size:'M',stock:20,price:2000,mrp:2500,specifications:{size:'M',colour:'Navy',audience:'Men'}};
 const id=await product(seller,input);
 await denied(()=>call('admin/products/'+id+'/edit','PUT',{...input,version:2},buyer),403);
 const item=(await call('products/'+id)).product;
 await call('admin/products/'+id+'/edit','PUT',{...item,...input,price:1800,version:item.version},owner);
 assert.equal((await call('products')).total,0);
 await call('admin/products/'+id,'PUT',{status:'approved',version:item.version+1});
 assert.equal((await call('products?category=Fashion&spec_size=M')).total,1);
 assert.equal((await call('products?category=Fashion&spec_size=XL')).total,0);
 await call('admin/coupons','POST',{code:'LAUNCH10',amount:1000,minimum:1000,active:true});await call('admin/coupons','POST',{code:'HIDDEN',amount:500,minimum:0,active:false});
 assert.equal((await call('offers','GET',{},null)).offers[0].code,'LAUNCH10');assert.equal((await call('offers','GET',{},null)).offers.length,1);
 await cart(id,1);const q=await call('checkout/quote','POST',{coupon:'LAUNCH10'},buyer);assert.equal(q.discount,1000);
});

test('accepted RFQ converts once at negotiated price and freight; return workflow remains private',async()=>{
 await registerAndApprove();const initial=(await call('platform')).settings;
 await call('admin/platform','PUT',{...initial,mode:'single',industry:'packaging',enabledCategories:['Corrugated boxes'],shoppingModes:['shop']});
 const id=await product(seller,{category:'Corrugated boxes',mode:'shop',name:'Trade carton',stock:2000,price:2000,mrp:2500,minimum:10});
 const r=await call('rfqs','POST',{productId:id,quantity:1200,pin:'201301',notes:'Bulk shipment'},buyer);
 await call('seller/rfqs/'+r.id,'PUT',{version:1,unitPrice:1000,freight:5000,validDays:7,terms:'Inclusive quote'},seller);await call('rfqs/'+r.id,'PUT',{version:2,action:'accept'},buyer);
 const b={version:3,recipient:'Test Buyer',address:'123 Example Street',expectedTotal:1205000,paymentMethod:'cod'};
 await denied(()=>call('rfqs/'+r.id+'/order','POST',b,other),404);await denied(()=>call('rfqs/'+r.id+'/order','POST',{...b,expectedTotal:1},buyer),409);
 const o=await call('rfqs/'+r.id+'/order','POST',b,buyer);assert.equal(o.total,b.expectedTotal);assert.equal((await call('rfqs/'+r.id+'/order','POST',b,buyer)).id,o.id);assert.equal(scalar('SELECT stock n FROM products'),800);
 const order=(await call('orders','GET',{},buyer)).orders[0],fid=order.fulfilments[0].id,itemId=order.items[0].id;
 await denied(()=>call('returns','POST',{itemId,quantity:1,kind:'damaged',reason:'Cartons arrived damaged'},buyer),409);
 for(const status of ['accepted','packing'])await call('seller/fulfilments/'+fid,'PUT',{status},seller);
 await call('seller/fulfilments/'+fid+'/tracking','PUT',{carrier:'Local carrier',tracking:'TEST123'},seller);
 for(const status of ['shipped','delivered'])await call('seller/fulfilments/'+fid,'PUT',{status},seller);
 const ret=await call('returns','POST',{itemId,quantity:1,kind:'damaged',reason:'Cartons arrived damaged'},buyer);
 assert.equal((await call('returns','GET',{},other)).requests.length,0);await denied(()=>call('returns','POST',{itemId,quantity:1,kind:'return',reason:'Duplicate request'},buyer),409);
 await call('seller/returns/'+ret.id,'PUT',{version:1,status:'approved',note:'Return accepted'},seller);await call('seller/returns/'+ret.id,'PUT',{version:2,status:'received',note:'Item received'},seller);
 await denied(()=>call('seller/returns/'+ret.id,'PUT',{version:3,status:'resolved',note:'Done'},seller),409);
 await call('admin/returns/'+ret.id,'PUT',{version:3,status:'resolved',note:'Resolution recorded; no automatic refund'});
 assert.equal((await call('returns','GET',{},buyer)).requests[0].status,'resolved');assert.equal(scalar('SELECT stock n FROM products'),800);
});

test('owner creates structured sector products for real approved merchants and manages stock',async()=>{
 const shopId=await registerAndApprove();const initial=(await call('platform')).settings;await call('admin/platform','PUT',{...initial,mode:'single',industry:'packaging',enabledCategories:['Corrugated boxes'],shoppingModes:['shop']});
 const input={...productBody,shopId,category:'Corrugated boxes',mode:'shop',name:'Shipping carton',specifications:{length:'30',width:'20',height:'15',ply:'5',material:'Kraft',pack:'10',dimensionBasis:'Internal dimensions'}};
 await denied(()=>call('admin/products','POST',input,buyer),403);await denied(()=>call('admin/products','POST',{...input,specifications:{}},owner),400);
 const p=await call('admin/products','POST',input,owner);await call('admin/products/'+p.id,'PUT',{status:'approved',version:1},owner);
 await call('admin/stock/'+p.id,'PUT',{stock:50,version:2},owner);await denied(()=>call('admin/stock/'+p.id,'PUT',{stock:1,version:2},owner),409);
 const overview=await call('admin/catalogue-summary');assert.equal(overview.counts[0].published,1);assert.equal(overview.counts[0].lowStock,0);assert.equal((await call('admin/catalogue?scope=active')).total,1);
 await call('admin/platform','PUT',{...(await call('platform')).settings,industry:'fashion',enabledCategories:['Fashion']});
 assert.equal((await call('admin/catalogue?scope=active')).total,0);assert.equal((await call('admin/catalogue?scope=inactive')).total,1);assert.equal((await call('admin/catalogue?scope=all')).products[0].stock,50);
});

test('bulk catalogue validation is atomic and receipt acknowledgement is private',async()=>{
 const shopId=await registerAndApprove(),header='name,category,mode,description,size,price,mrp,stock,image,spec_weight,spec_ingredients,spec_storage,hsn',row='Test grocery,Groceries,quick,Verified illustrative grocery,500 g,200,250,5,https://images.unsplash.com/photo-1546435770-a3e426bf472b,500 g,Rice,Dry,1006',csv=header+'\n'+row;
 await denied(()=>call('admin/catalogue/import','POST',{shopId,csv,validateOnly:false},buyer),403);
 const preview=await call('admin/catalogue/import','POST',{shopId,csv,validateOnly:true});assert.equal(preview.valid,1);assert.equal(scalar('SELECT COUNT(*) n FROM products'),0);
 const invalid=await call('admin/catalogue/import','POST',{shopId,csv:csv+'\n'+row.replace('Groceries','Fashion'),validateOnly:false});assert.equal(invalid.created,0);assert.equal(scalar('SELECT COUNT(*) n FROM products'),0);
 const result=await call('admin/catalogue/import','POST',{shopId,csv,validateOnly:false});assert.equal(result.created,1);assert.equal((await call('admin/catalogue/export')).rows.length,1);
 const id=(sql.prepare('SELECT id FROM products').get() as any).id;await call('admin/products/'+id,'PUT',{status:'approved',version:1});await cart(id,1);const q=await call('checkout/quote','POST',{},buyer);const order=await call('checkout','POST',{idempotencyKey:crypto.randomUUID(),recipient:'Test Buyer',address:'123 Example Road',pin:'201301',expectedTotal:q.total,paymentMethod:'cod'},buyer);const f=(await call('orders','GET',{},buyer)).orders[0].fulfilments[0];
 await denied(()=>call('orders/'+order.id+'/received','POST',{fulfilmentId:f.id},buyer),409);await denied(()=>call('orders/'+order.id+'/received','POST',{fulfilmentId:f.id},other),404);
 for(const status of ['accepted','packing','shipped','delivered'])await call('seller/fulfilments/'+f.id,'PUT',{status},seller);
 const receipt=await call('orders/'+order.id+'/received','POST',{fulfilmentId:f.id},buyer);assert.equal((await call('orders/'+order.id+'/received','POST',{fulfilmentId:f.id},buyer)).receivedAt,receipt.receivedAt);assert.equal((await call('admin/sales-analytics')).rows[0].units,1);
});

test('clothing matrix and internal barcode labels use stable separate SKU rows',async()=>{
 const {clothingMatrix,csvParse,csvProducts}=await import('../lib/catalogue-tools');const {barcodeSvg}=await import('../lib/internal-barcode');
 const source='name,category,mode,description,size,price,mrp,stock,image,spec_audience,spec_type,spec_material\nShirt,Fashion,shop,Cotton shirt for daily wear,M,500,600,10,https://images.unsplash.com/photo-1546435770-a3e426bf472b,Men,Shirt,Cotton';
 const generated=clothingMatrix(source,'S,M','Black,White','shirt-group');assert.equal(csvParse(generated).length,5);const rows=csvProducts(generated);assert.equal(rows.length,4);assert.ok(rows.every(r=>r.stock===0&&r.variantGroup==='shirt-group'));assert.equal(rows[3].specifications.colour,'White');assert.match(barcodeSvg('SB-ABC-123'),/<rect/);assert.throws(()=>barcodeSvg('<script>'));
});

test('owner-entered jewellery pricing uses actual purity, validated net weight and versioned final prices',async()=>{
 const shopId=await registerAndApprove();const settings=(await call('platform')).settings;await call('admin/platform','PUT',{...settings,mode:'single',industry:'jewellery',enabledCategories:['Jewellery'],shoppingModes:['shop']});
 const created=await call('admin/products','POST',{...productBody,shopId,category:'Jewellery',mode:'shop',name:'Gold ring',price:500000,mrp:500000,size:'12',specifications:{type:'Ring',metal:'Gold',purity:'22K',weight:'2.5',size:'12'}});
 const path='admin/products/'+created.id+'/metal-price',b={version:1,netWeight:'2',rate:500000,making:100000,stones:10000,other:5000,source:'Merchant rate sheet',rateDate:new Date().toISOString().slice(0,10)};
 await denied(()=>call(path,'POST',b,buyer),403);await denied(()=>call(path,'POST',{...b,netWeight:'3'}),400);
 const preview=await call(path,'POST',b);assert.equal(preview.quote.price,1115000);assert.equal(scalar('SELECT price n FROM products'),500000);
 await call(path,'POST',{...b,apply:true,expectedPrice:preview.quote.price,confirmFinalPrice:true});assert.equal(scalar('SELECT price n FROM products'),1115000);await denied(()=>call(path,'POST',b),409);
});

test('cart snapshots, postcode quotes, recommendations and order history respect ownership and active stock',async()=>{
 await registerAndApprove();const a=await product(seller,{name:'Fresh rice'}),b=await product(seller,{name:'Fresh dal'});await product(seller,{name:'No stock',stock:0});
 assert.equal((await call('recommendations?pin=201301&category=Groceries&exclude='+a,'GET',{},null)).items[0].id,b);
 assert.equal((await call('recommendations?pin=999999','GET',{},null)).items.length,0);
 const updated=await cart(a,1);assert.equal(updated.items[0].quantity,1);
 await denied(()=>call('checkout/quote','POST',{pin:'999999'},buyer),409);
 await call('checkout/quote','POST',{pin:'201301'},buyer);const order=await checkout(buyer,crypto.randomUUID(),{paymentMethod:'cod'});
 assert.equal((await call('orders?q=Fresh rice','GET',{},buyer)).total,1);assert.equal((await call('orders?q='+order.id,'GET',{},other)).total,0);assert.equal((await call('orders?page=2','GET',{},buyer)).orders.length,0);
 await denied(()=>call('admin/operations','GET',{},buyer),403);assert.equal((await call('admin/operations')).counts.low_stock,3);
});

test('all sector listing definitions have valid required fields and category-specific defaults',async()=>{const {specFields,requiredSpecs,listingMode,listingUnit}=await import('../lib/product-specifications');const {categories,productInput,assertCompleteListing}=await import('../lib/domain');for(const category of categories){const fields=specFields[category];assert.ok(fields?.length,category);const specifications=Object.fromEntries(fields.filter(f=>requiredSpecs[category]?.includes(f.key)).map(f=>[f.key,f.options?.[0]||f.example]));const p=productInput({...productBody,category,mode:listingMode(category,['quick','shop']),mrp:undefined,specifications});assertCompleteListing(p);assert.equal(p.mrp,p.price);assert.ok(listingUnit(category).example)}assert.equal(listingMode('Fashion',['quick','shop']),'shop');assert.equal(listingMode('Groceries',['quick','shop']),'quick')});
test('quote rejects same-total basket changes and fulfilment updates safely replay',async()=>{await registerAndApprove();const a=await product(seller,{name:'Fresh rice'}),b=await product(seller,{name:'Fresh dal'});await cart(a,1);const q=await call('checkout/quote','POST',{pin:'201301'},buyer);await cart(a,0);await cart(b,1);const body={idempotencyKey:crypto.randomUUID(),recipient:'Test Buyer',address:'123 Example Street',pin:'201301',expectedTotal:q.total,paymentMethod:'cod',quoteToken:q.quoteToken};await denied(()=>call('checkout','POST',body,buyer),409);const fresh=await call('checkout/quote','POST',{pin:'201301'},buyer);const o=await call('checkout','POST',{...body,quoteToken:fresh.quoteToken},buyer);const fid=(await call('orders','GET',{},buyer)).orders[0].fulfilments[0].id;await call('seller/fulfilments/'+fid,'PUT',{status:'accepted',expectedStatus:'placed'},seller);assert.equal((await call('seller/fulfilments/'+fid,'PUT',{status:'accepted',expectedStatus:'placed'},seller)).replayed,true);await denied(()=>call('seller/fulfilments/'+fid,'PUT',{status:'packing',expectedStatus:'placed'},seller),409);assert.equal((await call('orders?q='+o.id,'GET',{},buyer)).total,1)});

test('request hardening bounds streamed JSON, validates image signatures and skips auth only on public reads',async()=>{const {boundedJson,validImageSignature,publicRead}=await import('../lib/request-safety');assert.equal(publicRead('GET',['products','abc']),true);assert.equal(publicRead('GET',['me']),false);assert.equal(publicRead('GET',['orders']),false);assert.equal(publicRead('PUT',['products']),false);assert.equal(publicRead('GET',['admin','products']),false);assert.deepEqual(await boundedJson(new Request('https://commerce.test',{method:'POST',body:'{"ok":true}'})),{ok:true});await denied(()=>boundedJson(new Request('https://commerce.test',{method:'POST',body:JSON.stringify({x:'a'.repeat(70000)})})),413);await denied(()=>boundedJson(new Request('https://commerce.test',{method:'POST',body:'[]'})),400);assert.equal(validImageSignature(new Uint8Array([137,80,78,71,13,10,26,10]),'image/png'),true);assert.equal(validImageSignature(new TextEncoder().encode('<script>'),'image/png'),false);await denied(()=>call('products?page=1.5','GET',{},null),400);await denied(()=>call('products?limit=25','GET',{},null),400)});

test('supplier purchase receipt is private, state guarded and adds stock once',async()=>{const shopId=await registerAndApprove(),id=await product();const supplier=await call('seller/procurement/suppliers','POST',{name:'Test supplier'},seller);const requestId=crypto.randomUUID(),body={supplierId:supplier.id,productId:id,quantity:10,unitCost:1000,requestId};await denied(()=>call('seller/procurement/orders','POST',body,buyer),403);const po=await call('seller/procurement/orders','POST',body,seller);assert.equal((await call('seller/procurement/orders','POST',body,seller)).replayed,true);const path='seller/procurement/orders/'+po.id;await denied(()=>call(path,'PUT',{status:'received',version:1,confirmReceived:true},seller),409);await call(path,'PUT',{status:'ordered',version:1},seller);await denied(()=>call(path,'PUT',{status:'received',version:2},seller),400);await call(path,'PUT',{status:'received',version:2,confirmReceived:true},seller);assert.equal(scalar('SELECT stock n FROM products'),13);assert.equal((await call(path,'PUT',{status:'received',version:2,confirmReceived:true},seller)).replayed,true);assert.equal(scalar('SELECT stock n FROM products'),13);assert.equal((await call('admin/procurement?shopId='+shopId)).orders.length,1)});
