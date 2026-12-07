import type {DatabaseBinding} from './database';
import {ApiError} from './domain';
export type CustomerIdentity={userId:string;email:string;displayName:string;provider?:string;lastSignInAt?:string|null;emailVerifiedAt?:string|null;createdAt?:string|null};
export function customerIdentity(u:{id:string;email?:string;email_confirmed_at?:string;created_at?:string;last_sign_in_at?:string;app_metadata?:Record<string,unknown>;user_metadata?:Record<string,unknown>}):CustomerIdentity|null{
 if(!u.email||!u.email_confirmed_at)return null;
 const name=[u.user_metadata?.display_name,u.user_metadata?.full_name,u.user_metadata?.name,u.email].find(v=>typeof v==='string'&&v.trim()) as string;
 const provider=u.app_metadata?.provider;
 return {userId:u.id,email:u.email,displayName:name.trim().slice(0,120),provider:provider==='google'?'google':provider==='email'?'email':'other',lastSignInAt:u.last_sign_in_at||null,emailVerifiedAt:u.email_confirmed_at,createdAt:u.created_at||null};
}
export async function syncCustomer(db:DatabaseBinding,i:CustomerIdentity){
 const old=await db.prepare('SELECT id,email,registration_provider,last_sign_in_at,email_verified_at FROM accounts WHERE id=?').bind(i.userId).first();
 if(!old)await db.prepare('INSERT OR IGNORE INTO accounts(id,email,name,created_at,registration_provider,last_sign_in_at,email_verified_at) VALUES(?,?,?,?,?,?,?)').bind(i.userId,i.email,i.displayName.slice(0,120),i.createdAt||new Date().toISOString(),i.provider||'unknown',i.lastSignInAt||null,i.emailVerifiedAt||null).run();
 else if(old.email!==i.email||(i.provider&&old.registration_provider==='unknown')||(i.lastSignInAt&&old.last_sign_in_at!==i.lastSignInAt)||(i.emailVerifiedAt&&old.email_verified_at!==i.emailVerifiedAt))await db.prepare("UPDATE accounts SET email=?,registration_provider=CASE WHEN registration_provider='unknown' THEN ? ELSE registration_provider END,last_sign_in_at=COALESCE(?,last_sign_in_at),email_verified_at=COALESCE(?,email_verified_at) WHERE id=?").bind(i.email,i.provider||'unknown',i.lastSignInAt||null,i.emailVerifiedAt||null,i.userId).run();
}
export function customerPhone(raw:unknown){if(typeof raw!=='string')throw new ApiError(400,'Enter a valid Indian mobile number.');let n=raw.replace(/[\s()-]/g,'');if(n.startsWith('+91'))n=n.slice(3);if(!/^[6-9]\d{9}$/.test(n))throw new ApiError(400,'Enter a valid 10-digit Indian mobile number.');return '+91'+n}
