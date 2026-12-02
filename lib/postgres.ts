import pg from 'pg';
import type {DatabaseBinding,Statement,QueryResult} from './database';
const tables=new Set(['platform_settings','accounts','addresses','audit_log','carts','coupons','fulfilments','order_events','order_items','orders','products','reviews','shops','tickets','wishlists','payment_claims','trade_requests','business_profiles','return_requests','api_rate_limits','suppliers','purchase_orders','warehouses','warehouse_stock','warehouse_moves','warehouse_allocations','delivery_slots','box_production','box_production_events','seller_onboarding','product_requests','category_requests','ticket_messages','product_price_history','seller_transfer_records','order_refund_records','shipment_refund_records','bundle_components','bundle_reservations','listing_reports']);
/** Only server-authored templates enter this adapter. Values always use PostgreSQL bind parameters. */
export function postgresQuery(source:string){
 let n=0;let quoted=false;let query='';
 for(let i=0;i<source.length;i++){const c=source[i];if(c==="'"&&source[i+1]==="'"&&quoted){query+="''";i++;continue}if(c==="'")quoted=!quoted;query+=c==='?'&&!quoted?'$'+(++n):c}
 const ignored=/\bINSERT OR IGNORE\b/i.test(query);query=query.replace(/\bINSERT OR IGNORE\b/gi,'INSERT');
 query=query.replace(/GROUP_CONCAT\(DISTINCT f.status\)/g,"string_agg(DISTINCT f.status,',')");
 query=query.replace(/\bLIKE\b/g,'ILIKE');
 query=query.replace(/\b(FROM|JOIN|UPDATE|INTO)\s+([a-z_]+)\b/gi,(match,verb,table)=>tables.has(table.toLowerCase())?`${verb} swiftbasket.${table}`:match);
 return ignored?query+' ON CONFLICT DO NOTHING':query;
}
pg.types.setTypeParser(20,value=>Number(value));pg.types.setTypeParser(1700,value=>Number(value));
let pool:pg.Pool|undefined;
export function postgresDatabase(connectionString:string):DatabaseBinding{
 if(!pool){pool=new pg.Pool({connectionString,max:2,idleTimeoutMillis:15000,connectionTimeoutMillis:3000,ssl:['localhost','127.0.0.1','::1'].includes(new URL(connectionString).hostname)?undefined:{rejectUnauthorized:true,...(process.env.DATABASE_CA_CERT?{ca:process.env.DATABASE_CA_CERT}:{})}});pool.on('error',()=>console.warn('Idle database connection lost'));}
 return bindingForPool(pool);
}
export function bindingForPool(connection:Pick<pg.Pool,'query'|'connect'>):DatabaseBinding{
 class Prepared implements Statement{
  values:any[]=[];constructor(public sql:string){}
  bind(...values:any[]){const bound=new Prepared(this.sql);bound.values=values;return bound}
  async first(){return (await this.all()).results?.[0]??null}
  async all():Promise<QueryResult>{const r=await connection.query(postgresQuery(this.sql),this.values);return {results:r.rows,meta:{changes:r.rowCount??0},success:true}}
  async run(){return this.all()}
 }
 return {prepare:sql=>new Prepared(sql),async batch(statements){const client=await connection.connect();try{await client.query('BEGIN');const results:QueryResult[]=[];for(const statement of statements){if(!(statement instanceof Prepared))throw Error('Foreign query object rejected.');const r=await client.query(postgresQuery(statement.sql),statement.values);results.push({results:r.rows,meta:{changes:r.rowCount??0},success:true})}await client.query('COMMIT');return results}catch(error){await client.query('ROLLBACK');throw error}finally{client.release()}}};
}
