import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import Workspace from '../../../components/workspace';
import {isAccountSection} from '../../../lib/account-navigation';
export const metadata:Metadata={robots:{index:false,follow:false}};
export default async function AccountSectionPage({params}:{params:Promise<{section:string}>}){
 const {section}=await params;
 if(!isAccountSection(section))notFound();
 return <Workspace area="account" initialAccountSection={section}/>;
}
