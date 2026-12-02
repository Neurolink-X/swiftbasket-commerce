import {readPlatform,defaultPlatform} from '../../lib/platform';
import {postgresDatabase} from '../../lib/postgres';
import {actionAccent} from '../../lib/platform-storefront';
export const dynamic='force-dynamic';
export async function GET(){const settings=process.env.DATABASE_URL?await readPlatform(postgresDatabase(process.env.DATABASE_URL)):defaultPlatform;const letter=(Array.from(settings.brandName)[0]||'S').toUpperCase().replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${actionAccent(settings.accent)}"/><text x="32" y="46" font-family="system-ui,sans-serif" font-size="40" font-weight="700" text-anchor="middle" fill="white">${letter}</text></svg>`,{headers:{'content-type':'image/svg+xml','cache-control':'no-cache','x-content-type-options':'nosniff'}})}
