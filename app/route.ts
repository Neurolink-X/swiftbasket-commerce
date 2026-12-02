import { STORE_HTML } from '../lib/storefront';
export async function GET() { return new Response(STORE_HTML, {headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}}); }
