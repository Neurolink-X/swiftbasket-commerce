import {handleCommerce} from '../../../lib/commerce';
import {previewCatalogue} from '../../../lib/preview-catalogue';
import {ApiError} from '../../../lib/domain';
import {verifiedIdentity} from '../../../lib/supabase-server';
import {limitAccount} from '../../../lib/rate-limit';
import {publicRead} from '../../../lib/request-safety';
import {postgresDatabase} from '../../../lib/postgres';
import {liveSeoContext,boundedPublicRead,databaseCircuitOpen,isDatabaseUnavailable,noteDatabaseFailure} from '../../../lib/seo-runtime';
import {homeSeo} from '../../../lib/seo';
export const dynamic='force-dynamic';export const runtime='nodejs';
async function handler(request:Request,context:{params:Promise<{path:string[]}>}){
 const requestId=crypto.randomUUID();
 try{
  const path=(await context.params).path;const url=process.env.DATABASE_URL;if(!url){const preview=request.method==='GET'?previewCatalogue(request,path):null;if(preview)return Response.json(preview,{headers:{'cache-control':'no-store'}});throw new ApiError(503,'Database setup is pending. Configure the isolated SwiftBasket Supabase connection.');}
  if(request.method==='GET'&&path.join('/')==='availability'){try{const ctx=await liveSeoContext();await boundedPublicRead(()=>homeSeo(ctx,''));return Response.json({available:true},{headers:{'cache-control':'no-store'}})}catch{throw new ApiError(503,'Live database temporarily unavailable.');}}
  if(databaseCircuitOpen())throw new ApiError(503,'Live database temporarily unavailable. Please retry shortly.');
  const db=postgresDatabase(url),identity=publicRead(request.method,path)?null:await verifiedIdentity();if(identity&&!['GET','HEAD'].includes(request.method)&&request.headers.get('origin')===new URL(request.url).origin)await limitAccount(db,identity.userId,path[0]==='checkout'||path[0]==='rfqs'&&path[2]==='order'?'checkout':'write');
  const data=await handleCommerce(request,path,{db,identity,ownerEmail:process.env.COMMERCE_OWNER_EMAIL,manualUpiEnabled:!!process.env.COMMERCE_OWNER_EMAIL,sellerOnboardingRequired:true,sellerKycKey:process.env.SELLER_KYC_ENCRYPTION_KEY});
  return Response.json(data,{headers:{'cache-control':'private, no-store','x-content-type-options':'nosniff','vary':'Cookie','x-request-id':requestId}});
 }catch(error){if(isDatabaseUnavailable(error)){noteDatabaseFailure(error);return Response.json({error:'Live database temporarily unavailable. Please retry shortly.',requestId},{status:503,headers:{'cache-control':'no-store','retry-after':'15','x-request-id':requestId}})}if(error instanceof ApiError)return Response.json({error:error.message},{status:error.status,headers:{'cache-control':'no-store','x-request-id':requestId,...(error.status===503?{'retry-after':'15'}:{})}});console.error('Commerce request failed',{requestId,errorType:error instanceof Error?error.name:'Unknown error'});return Response.json({error:'The service could not complete this request. Please retry.',requestId},{status:500,headers:{'cache-control':'no-store','x-request-id':requestId}})}
}
export const GET=handler,POST=handler,PUT=handler,DELETE=handler;
