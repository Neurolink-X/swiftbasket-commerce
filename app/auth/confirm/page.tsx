import {requestPlatform} from '../../../lib/request-platform';
import ConfirmEmail from '../../../components/confirm-email';
export const dynamic='force-dynamic';
export const metadata={title:'Confirm your email address',robots:{index:false,follow:false},referrer:'no-referrer' as const};
export default async function Confirm(){const s=await requestPlatform();return <ConfirmEmail brandName={s.brandName}/>}
