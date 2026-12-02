import {sitemap} from '../../lib/seo';
import {liveSeoContext,seoUnavailable} from '../../lib/seo-runtime';
export const dynamic='force-dynamic';
export async function GET(){try{return await sitemap(await liveSeoContext())}catch{return seoUnavailable()}}
