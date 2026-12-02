import type {Metadata} from 'next';
import './globals.css';
export const metadata:Metadata={title:'SwiftBasket — Commerce workspace',description:'Customer, shopkeeper and admin workspaces connected to a shared commerce database.',icons:{icon:'/favicon.svg'}};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body>{children}</body></html>}
