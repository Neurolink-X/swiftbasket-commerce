import {notFound} from 'next/navigation';
import {requestPlatform} from '../../lib/request-platform';
import BoxStudio from '../../components/box-studio';
export const metadata={title:'Corrugated box studio',description:'Configure custom corrugated boxes and request supplier quotations.'};
export default async function Page(){const s=await requestPlatform();if(!s.enabledCategories.includes('Corrugated boxes')||!s.shoppingModes.includes('shop'))notFound();return <main className="shopping-guide box-studio"><nav><a href="/">Home</a> / <a href="/shop/category/corrugated-boxes">Corrugated boxes</a></nav><h1>Configure your corrugated box</h1><p>Design a box, estimate costs and request comparable quotations from approved suppliers.</p><BoxStudio/></main>}
