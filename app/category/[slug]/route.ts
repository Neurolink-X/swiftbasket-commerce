import {categoryPage} from '../../../lib/seo';
import {liveSeoContext,seoUnavailable} from '../../../lib/seo-runtime';
export const dynamic='force-dynamic';
export async function GET(request:Request,{params}:{params:Promise<{slug:string}>}){try{return await categoryPage(await liveSeoContext(),(await params).slug,new URL(request.url).searchParams.get('page'),new URL(request.url).searchParams.get('genre'))}catch{return seoUnavailable()}}
