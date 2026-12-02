export const dynamic='force-dynamic';
import {activeSectors} from '../lib/platform';
import {requestPlatform} from '../lib/request-platform';
import type {Metadata} from 'next';
import './globals.css';
import {actionAccent,currentTheme} from '../lib/store-theme';
export async function generateMetadata():Promise<Metadata>{const settings=await requestPlatform();return {title:settings.brandName+' — '+settings.headline,description:settings.tagline,icons:{icon:'/brand-icon.svg'}}}
export default async function RootLayout({children}:{children:React.ReactNode}){const settings=await requestPlatform();return <html lang="en"><body data-industry={settings.mode!=='multi'&&activeSectors(settings).length===1?activeSectors(settings)[0]:settings.mode} style={{'--green':actionAccent(currentTheme(settings)),'--store-tint':currentTheme(settings)} as React.CSSProperties}>{children}</body></html>}
