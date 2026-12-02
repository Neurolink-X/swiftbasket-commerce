export const dynamic='force-dynamic';
import {platformStorefront} from '../lib/platform-storefront';
import {homeSeo} from '../lib/seo';
import {liveSeoContext,seoUnavailable} from '../lib/seo-runtime';
export async function GET(){try{const ctx=await liveSeoContext();let html=platformStorefront(ctx.settings);if(!ctx.db)html=html.replace(/<body[^>]*>/,match=>match+'<div class="setup-banner" role="status">Preview catalogue only · Database connection pending. Orders, login and payments are not active.</div>');html=await homeSeo(ctx,html);return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}})}catch{return seoUnavailable()}}
