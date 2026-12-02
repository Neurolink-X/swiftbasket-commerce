import {handleCommerce} from '../../../lib/commerce';
import {previewCatalogue} from '../../../lib/preview-catalogue';
import {ApiError} from '../../../lib/domain';
import {verifiedIdentity} from '../../../lib/supabase-server';
import {postgresDatabase} from '../../../lib/postgres';
export const dynamic='force-dynamic';export const runtime='nodejs';
async function handler(request:Request,context:{params:Promise<{path:string[]}>}){
 try{
  const path=(await context.params).path;const url=process.env.DATABASE_URL;if(!url){const preview=request.method==='GET'?previewCatalogue(request,path):null;if(preview)return Response.json(preview,{headers:{'cache-control':'no-store'}});throw new ApiError(503,'Database setup is pending. Configure the isolated SwiftBasket Supabase connection.');}
  const data=await handleCommerce(request,path,{db:postgresDatabase(url),identity:await verifiedIdentity(),ownerEmail:process.env.COMMERCE_OWNER_EMAIL,manualUpiEnabled:!!process.env.COMMERCE_OWNER_EMAIL});
  return Response.json(data,{headers:{'cache-control':'private, no-store','x-content-type-options':'nosniff','vary':'Cookie'}});
 }catch(error){if(error instanceof ApiError)return Response.json({error:error.message},{status:error.status,headers:{'cache-control':'no-store'}});console.error('Commerce request failed',error instanceof Error?error.name:'Unknown error');return Response.json({error:'The service could not complete this request. Please retry.'},{status:500,headers:{'cache-control':'no-store'}})}
}
export const GET=handler,POST=handler,PUT=handler,DELETE=handler;
