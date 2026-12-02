import {requestPlatform} from '../../../lib/request-platform';
import ConfirmEmail from '../../../components/confirm-email';
export const dynamic='force-dynamic';
export default async function Confirm(){const s=await requestPlatform();return <ConfirmEmail brandName={s.brandName}/>}
