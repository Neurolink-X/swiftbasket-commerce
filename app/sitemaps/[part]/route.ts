import {sitemap} from '../../../lib/seo';
import {liveSeoContext,seoUnavailable} from '../../../lib/seo-runtime';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params}:{params:Promise<{part:string}>}){try{return await sitemap(await liveSeoContext(),(await params).part)}catch{return seoUnavailable()}}
