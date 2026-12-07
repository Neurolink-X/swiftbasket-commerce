import {supabaseServer} from '../../../lib/supabase-server';
import {authCallbackRedirect} from '../../../lib/auth-flow';
export async function GET(request:Request){const url=new URL(request.url),code=url.searchParams.get('code'),raw=url.searchParams.get('next'),google=url.searchParams.get('flow')==='google';try{if(code){const client=await supabaseServer();const {data,error}=await client.auth.exchangeCodeForSession(code);if(!error&&data.user?.email_confirmed_at)return authCallbackRedirect(raw,true,google)}}catch{}return authCallbackRedirect(raw,false,google)}
