import {supabaseServer} from '../../../lib/supabase-server';
import {authDestination} from '../../../lib/auth-flow';
export async function GET(request:Request){const url=new URL(request.url),code=url.searchParams.get('code'),raw=url.searchParams.get('next'),next=raw==='/login/reset'?raw:authDestination(raw);try{if(code){const client=await supabaseServer();const {data,error}=await client.auth.exchangeCodeForSession(code);if(!error&&data.user?.email_confirmed_at)return Response.redirect(url.origin+next,303)}}catch{}return Response.redirect(url.origin+'/login?error=confirmation_failed',303)}
