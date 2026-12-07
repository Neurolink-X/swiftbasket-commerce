import {requestPlatform} from '../../lib/request-platform';
import {actionAccent} from '../../lib/store-theme';
export const dynamic='force-dynamic';
export async function GET(){const s=await requestPlatform();return Response.json({id:'/',name:s.brandName,short_name:s.brandName.slice(0,24),description:s.tagline,start_url:'/',scope:'/',display:'standalone',background_color:actionAccent(s.accent),theme_color:actionAccent(s.accent),lang:'en-IN',icons:[192,512].flatMap(size=>[{src:'/pwa-icon/'+size+'.png?v=2',sizes:size+'x'+size,type:'image/png',purpose:'any'},{src:'/pwa-icon/'+size+'.png?v=2',sizes:size+'x'+size,type:'image/png',purpose:'maskable'}])},{headers:{'content-type':'application/manifest+json','cache-control':'no-cache'}})}
