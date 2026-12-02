import {requestPlatform} from '../../lib/request-platform';
import {brandMark} from '../../lib/brand-mark';
export const dynamic='force-dynamic';
export async function GET(){return new Response(brandMark(await requestPlatform()),{headers:{'content-type':'image/svg+xml','cache-control':'no-cache','x-content-type-options':'nosniff'}})}
