export const dynamic='force-dynamic';
import { STORE_HTML } from '../lib/storefront';
export async function GET() { return new Response(process.env.DATABASE_URL?STORE_HTML:STORE_HTML.replace('<body>','<body><div class="setup-banner" role="status">Preview catalogue only · Database connection pending. Orders, login and payments are not active.</div>'), {headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}}); }
