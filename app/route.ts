export const dynamic='force-dynamic';
import {platformStorefront} from '../lib/platform-storefront';
import {homeSeo} from '../lib/seo';
import {storefrontSeoContext,degradedSeoContext,boundedPublicRead,outageBanner,seoUnavailable} from '../lib/seo-runtime';
export async function GET(){
 try{
  let ctx=await storefrontSeoContext();
  let html=platformStorefront(ctx.settings);
  if(ctx.db){
   try{html=await boundedPublicRead(()=>homeSeo(ctx,html))}
   catch{ctx=await degradedSeoContext();html=await homeSeo(ctx,platformStorefront(ctx.settings))}
  }else html=await homeSeo(ctx,html);
  if(ctx.databaseUnavailable)html=outageBanner(html);
  else if(!ctx.db)html=html.replace(/<body[^>]*>/,match=>match+'<div class="setup-banner" role="status">Preview catalogue only · Database connection pending. Orders, login and payments are not active.</div>');
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...(ctx.databaseUnavailable?{'x-robots-tag':'noindex, follow','x-store-mode':'degraded'}:{})}});
 }catch{return seoUnavailable()}
}
