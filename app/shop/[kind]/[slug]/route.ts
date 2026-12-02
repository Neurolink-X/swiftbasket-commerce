import {storefrontSeoContext,outageBanner,seoUnavailable} from '../../../../lib/seo-runtime';
import {resolveShopScope,shopPage} from '../../../../lib/shop-pages';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{kind:string;slug:string}>}){
 try{const ctx=await storefrontSeoContext(),{kind,slug}=await params,scope=resolveShopScope(ctx.settings,kind,slug);
 if(!scope)return new Response('This collection is not available. Return to the storefront at /.',{status:404,headers:{'cache-control':'no-store','x-robots-tag':'noindex'}});
 let html=shopPage(ctx.settings,scope);
 if(ctx.databaseUnavailable)html=outageBanner(html);else if(!ctx.db)html=html.replace(/<body[^>]*>/,match=>match+'<div class="setup-banner" role="status">Preview catalogue only · Orders and payments are not active.</div>');
 return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...(ctx.databaseUnavailable?{'x-store-mode':'degraded','x-robots-tag':'noindex, follow'}:{})}});
 }catch{return seoUnavailable()}
}
