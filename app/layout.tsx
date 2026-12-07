export const dynamic='force-dynamic';
import {activeSectors} from '../lib/platform';
import {requestPlatform} from '../lib/request-platform';
import type {Metadata} from 'next';
import './globals.css';
import './workspace-compact.css';
import './customer-account.css';
import './auth-verification.css';
import './retail-typography.css';
import './admin-dashboard.css';
import './seller-hub.css';
import '../public/store-loading.css';
import '../public/store-loading-feedback.css';
import '../public/interaction-focus.css';
import Script from 'next/script';
import {actionAccent,currentTheme} from '../lib/store-theme';
export async function generateMetadata():Promise<Metadata>{const settings=await requestPlatform();return {title:settings.brandName+' — '+settings.headline,description:settings.tagline,robots:{index:false,follow:false},manifest:'/manifest.webmanifest',appleWebApp:{capable:true},icons:{icon:'/brand-icon.svg?v=2',apple:'/pwa-icon/192.png?v=2'}}}
export default async function RootLayout({children}:{children:React.ReactNode}){const settings=await requestPlatform();return <html lang="en"><body data-industry={settings.mode!=='multi'&&activeSectors(settings).length===1?activeSectors(settings)[0]:settings.mode} style={{'--green':actionAccent(currentTheme(settings)),'--store-tint':currentTheme(settings)} as React.CSSProperties}>{children}<Script src="/store-interaction.js" strategy="afterInteractive"/><Script src="/store-sync.js" strategy="afterInteractive"/><Script src="/store-install.js" strategy="afterInteractive"/></body></html>}
