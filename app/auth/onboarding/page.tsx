import type {Metadata} from 'next';
import CustomerOnboarding from '../../../components/customer-onboarding';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Set up delivery | SwiftBasket',robots:{index:false,follow:false}};
export default function Page(){return <CustomerOnboarding/>}
