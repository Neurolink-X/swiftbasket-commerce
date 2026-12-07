import {createServerClient} from '@supabase/ssr';
import {cookies} from 'next/headers';
import {ApiError} from './domain';
import {customerIdentity} from './customer-identity';
export async function supabaseServer(){const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;if(!url||!key)throw new ApiError(503,'Supabase setup is pending. Configure the new SwiftBasket project’s URL and publishable key.');const store=await cookies();return createServerClient(url,key,{cookies:{getAll(){return store.getAll()},setAll(values){for(const {name,value,options} of values)store.set(name,value,options)}}})}
export async function verifiedIdentity(){const client=await supabaseServer();const {data,error}=await client.auth.getUser();if(error){if(error.name==='AuthSessionMissingError')return null;if(error.status===429||error.status===0||error.status===undefined||error.status>=500)throw new ApiError(503,'Account verification is temporarily unavailable. Please retry.');return null}return data.user?customerIdentity(data.user):null}
