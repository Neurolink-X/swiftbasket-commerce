import Login from '../../components/login-form';
import {readPlatform,defaultPlatform} from '../../lib/platform';
import {postgresDatabase} from '../../lib/postgres';
export const dynamic='force-dynamic';
export default async function LoginPage(){const settings=process.env.DATABASE_URL?await readPlatform(postgresDatabase(process.env.DATABASE_URL)):defaultPlatform;return <Login brandName={settings.brandName}/>}
