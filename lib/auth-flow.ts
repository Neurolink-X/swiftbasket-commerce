import {isAccountSection} from './account-navigation';
/** Only application workspaces are valid post-auth destinations. */
export function authDestination(raw:string|null|undefined){if(!raw||!raw.startsWith('/')||raw.startsWith('//')||raw.includes('\\')||/[\x00-\x20]/.test(raw))return '/account';try{const u=new URL(raw,'https://local.invalid');if(u.origin!=='https://local.invalid'||!(['/','/account','/seller','/admin','/box-studio'].includes(u.pathname)||/^\/shop\/(category|sector|mode)\/[a-z0-9-]{1,80}$/.test(u.pathname)||(u.pathname.startsWith('/account/')&&isAccountSection(u.pathname.slice('/account/'.length)))))return '/account';return u.pathname+u.search}catch{return '/account'}}
export function authMessage(error:any){const code=error?.code;if(code==='weak_password')return 'Choose a stronger password that meets the account service requirements.';if(code==='email_not_confirmed')return 'Verify your email before signing in.';if(code==='over_email_send_rate_limit'||code==='over_request_rate_limit'||error?.status===429)return 'Email or request limit reached. Wait before requesting another code.';if(code==='otp_expired')return 'This code or link has expired. Request a fresh email.';if(code==='invalid_credentials')return 'Email or password is incorrect.';if(code==='email_address_not_authorized'||code==='unexpected_failure'||error?.status>=500)return 'Authentication email/service is currently unavailable. Contact support if this persists.';return 'Unable to complete this request. Check your details or request a fresh email.'}

export const MIN_PASSWORD_LENGTH=8;
export function validNewPassword(password:string){return password.length>=MIN_PASSWORD_LENGTH&&password.length<=128}

export type ConfirmationPurpose='signup'|'otp'|'reset';
export function confirmationPurpose(value:unknown):ConfirmationPurpose{return value==='recovery'||value==='reset'?'reset':value==='magiclink'||value==='otp'?'otp':'signup'}

/** A relative Location resolves against the public browser URL, not a proxy's internal origin. */
export function authCallbackRedirect(raw:string|null|undefined,success:boolean,google=false){const target=success?(raw==='/login/reset'?raw:authDestination(raw)):'/login?'+new URLSearchParams({error:google?'google_failed':'confirmation_failed',next:authDestination(raw)});return new Response(null,{status:303,headers:{Location:target,'Cache-Control':'no-store'}})}

export function postLoginDestination(raw:string|null|undefined){const next=authDestination(raw);return '/auth/onboarding?'+new URLSearchParams({next});}
