import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../../chatgpt-auth';
import { handleCommerce } from '../../../lib/commerce';
import { ApiError } from '../../../lib/domain';
export const dynamic='force-dynamic';
async function handler(request:Request,context:{params:Promise<{path:string[]}>}){
 try{if(!env.DB)throw new ApiError(503,'Database binding is not available.');const data=await handleCommerce(request,(await context.params).path,{db:env.DB,identity:await getChatGPTUser(),ownerEmail:env.COMMERCE_OWNER_EMAIL});return Response.json(data,{headers:{'cache-control':'no-store','x-content-type-options':'nosniff','vary':'Cookie'}})}
 catch(error){if(error instanceof ApiError)return Response.json({error:error.message},{status:error.status,headers:{'cache-control':'no-store'}});console.error('Commerce request failed',error instanceof Error?error.message:'Unknown error');return Response.json({error:'The service could not complete this request. Please try again.'},{status:500,headers:{'cache-control':'no-store'}})}
}
export const GET=handler,POST=handler,PUT=handler,DELETE=handler;
