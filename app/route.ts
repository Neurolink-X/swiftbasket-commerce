export const dynamic='force-dynamic';
import {STORE_HTML} from '../lib/storefront';
import {postgresDatabase} from '../lib/postgres';
import {readPlatform} from '../lib/platform';
import {platformStorefront} from '../lib/platform-storefront';
export async function GET(){
 try{const html=process.env.DATABASE_URL?platformStorefront(await readPlatform(postgresDatabase(process.env.DATABASE_URL))):STORE_HTML.replace('<body>','<body><div class="setup-banner" role="status">Preview catalogue only · Database connection pending. Orders, login and payments are not active.</div>');return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}})}catch{return new Response('Store configuration is temporarily unavailable. Please retry.',{status:503,headers:{'content-type':'text/plain','cache-control':'no-store'}})}
}
