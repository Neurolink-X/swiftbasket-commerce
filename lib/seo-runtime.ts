import {postgresDatabase} from './postgres';
import {seoContext} from './seo';
export const liveSeoContext=()=>seoContext(process.env.DATABASE_URL?postgresDatabase(process.env.DATABASE_URL):undefined);
export const seoUnavailable=()=>new Response('Store temporarily unavailable. Please retry.',{status:503,headers:{'cache-control':'no-store','x-robots-tag':'noindex'}});
