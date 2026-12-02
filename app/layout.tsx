export const dynamic='force-dynamic';
import {readPlatform,defaultPlatform,activeSectors} from '../lib/platform';
import {postgresDatabase} from '../lib/postgres';
import type {Metadata} from 'next';
import './globals.css';
import {actionAccent,currentTheme} from '../lib/store-theme';
export async function generateMetadata():Promise<Metadata>{const settings=process.env.DATABASE_URL?await readPlatform(postgresDatabase(process.env.DATABASE_URL)):defaultPlatform;return {title:settings.brandName+' — '+settings.headline,description:settings.tagline,icons:{icon:'/brand-icon.svg'}}}
export default async function RootLayout({children}:{children:React.ReactNode}){const settings=process.env.DATABASE_URL?await readPlatform(postgresDatabase(process.env.DATABASE_URL)):defaultPlatform;return <html lang="en"><body data-industry={settings.mode!=='multi'&&activeSectors(settings).length===1?activeSectors(settings)[0]:settings.mode} style={{'--green':actionAccent(currentTheme(settings)),'--store-tint':currentTheme(settings)} as React.CSSProperties}>{children}</body></html>}
