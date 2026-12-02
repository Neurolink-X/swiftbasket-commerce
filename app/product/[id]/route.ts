import {productPage} from '../../../lib/seo';
import {liveSeoContext,seoUnavailable} from '../../../lib/seo-runtime';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params}:{params:Promise<{id:string}>}){try{return await productPage(await liveSeoContext(),(await params).id)}catch{return seoUnavailable()}}
