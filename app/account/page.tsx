import type {Metadata} from 'next';
import Workspace from '../../components/workspace';
export const metadata:Metadata={robots:{index:false,follow:false}};
export default function Account(){return <Workspace area="account"/>}
