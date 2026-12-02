import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import {ApiError} from './domain';
export async function supabaseServer(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;if(!url||!key)throw new ApiError(503,'Supabase setup is pending. Configure the new SwiftBasket project’s URL and publishable key.');const store=await cookies();return createServerClient(url,key,{cookies:{getAll(){return store.getAll()},setAll(values){for(const {name,value,options} of values)store.set(name,value,options)}}})}
export async function verifiedIdentity(){const client=await supabaseServer();const {data,error}=await client.auth.getUser();if(error||!data.user)return null;if(!data.user.email||!data.user.email_confirmed_at)return null;return {userId:data.user.id,email:data.user.email,displayName:typeof data.user.user_metadata?.display_name==='string'?data.user.user_metadata.display_name.slice(0,120):data.user.email}}
