import {postgresDatabase} from './postgres';
import {seoContext} from './seo';
import type {PlatformSettings} from './platform';

type Context=Awaited<ReturnType<typeof seoContext>>;
let lastSettings:{settings:PlatformSettings;at:number}|undefined;
let retryAt=0;
let pending:Promise<Context>|undefined;
const retryMs=15000;
const snapshotMs=24*60*60*1000;
export function isDatabaseUnavailable(error:unknown){
 const e=error as {code?:string;message?:string}|null;
 const code=e?.code||'';
 return /^(08|57P0[123]|53300|ECONN|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|ENOTFOUND|EAI_AGAIN|SWIFT_DB_TIMEOUT|SWIFT_DB_CIRCUIT)/.test(code)||/connection terminated|connection timeout|timeout exceeded when trying to connect|database is (starting up|shutting down)/i.test(e?.message||'');
}
export const databaseCircuitOpen=()=>Date.now()<retryAt;
export function noteDatabaseFailure(error:unknown){if(isDatabaseUnavailable(error)&&(error as {code?:string})?.code!=='SWIFT_DB_CIRCUIT')retryAt=Date.now()+retryMs}
export function databaseUnavailableError(){return Object.assign(new Error('Database temporarily unavailable'),{code:'SWIFT_DB_TIMEOUT'})}
export async function boundedPublicRead<T>(work:()=>Promise<T>):Promise<T>{
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([work(),new Promise<T>((_,reject)=>{timer=setTimeout(()=>reject(databaseUnavailableError()),4000)})])}
 catch(error){noteDatabaseFailure(error);throw error}
 finally{if(timer)clearTimeout(timer)}
}
export async function liveSeoContext():Promise<Context>{
 const url=process.env.DATABASE_URL;
 if(!url)return seoContext();
 if(databaseCircuitOpen())throw Object.assign(new Error('Database retry is cooling down'),{code:'SWIFT_DB_CIRCUIT'});
 if(!pending){pending=boundedPublicRead(()=>seoContext(postgresDatabase(url))).then(ctx=>{lastSettings={settings:ctx.settings,at:Date.now()};retryAt=0;return ctx}).finally(()=>{pending=undefined})}
 return pending;
}
export async function degradedSeoContext(){
 const ctx=await seoContext();
 return {...ctx,settings:lastSettings&&Date.now()-lastSettings.at<snapshotMs?lastSettings.settings:ctx.settings,databaseUnavailable:true as const};
}
export async function storefrontSeoContext():Promise<Context&{databaseUnavailable?:true}>{
 try{return await liveSeoContext()}catch(error){noteDatabaseFailure(error);return degradedSeoContext()}
}
export function outageBanner(html:string){
 return html.replace(/<body[^>]*>/,match=>match+'<div class="setup-banner" id="store-outage" role="status">Live catalogue temporarily unavailable. Browsing and help remain open. Orders, account changes and payments require a live connection. <a href="/">Retry storefront</a></div><script defer src="/store-recovery.js"></script>');
}
export const seoUnavailable=()=>new Response('Store temporarily unavailable. Please retry.',{status:503,headers:{'cache-control':'no-store','x-robots-tag':'noindex','retry-after':'15'}});
