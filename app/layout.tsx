export const dynamic='force-dynamic';
import {readPlatform,defaultPlatform} from '../lib/platform';
import {postgresDatabase} from '../lib/postgres';
import type {Metadata} from 'next';
import './globals.css';
export async function generateMetadata():Promise<Metadata>{const settings=process.env.DATABASE_URL?await readPlatform(postgresDatabase(process.env.DATABASE_URL)):defaultPlatform;return {title:settings.brandName+' — '+settings.headline,description:settings.tagline,icons:{icon:'/favicon.svg'}}}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
