import {robots} from '../../lib/seo';
import {liveSeoContext,seoUnavailable} from '../../lib/seo-runtime';
export const dynamic='force-dynamic';
export async function GET(){try{return await robots(await liveSeoContext())}catch{return seoUnavailable()}}
