import Link from 'next/link';
import {requestPlatform} from '../../lib/request-platform';
import {sectorGroups} from '../../lib/platform';
import {categoryPhoto} from '../../lib/home-merchandising';
import {categoryPath} from '../../lib/seo';
export const dynamic='force-dynamic';
export const metadata={title:'Shop by department',description:'Browse enabled departments and collections.'};
export default async function Departments(){
 const s=await requestPlatform(),groups=sectorGroups(s);
 return <main className="department-directory"><nav className="directory-top" aria-label="Breadcrumb"><Link href="/">{s.brandName}.</Link><span> / Departments</span><Link href="/account">Account</Link></nav><div className="directory-heading"><div><h1>Shop by department</h1><p>Discover the collections available in this store.</p></div><Link className="primary" href="/shop/mode/all">All products →</Link></div>{groups.map(group=><section key={group.key} className="directory-group"><div className="directory-group-heading"><h2>{group.label}</h2><Link href={'/shop/sector/'+group.key}>View collection →</Link></div><div className="directory-grid">{group.categories.map(c=><Link key={c} href={'/shop'+categoryPath(c)} className="directory-tile"><img src={categoryPhoto(c,s)||'/image-unavailable.svg'} alt="" width={240} height={160} loading="lazy" decoding="async"/><strong>{c}</strong></Link>)}</div></section>)}<div className="directory-bottom"><Link href="/">Back to home</Link><Link href="/help">Help & support</Link><Link href="/account/orders">My orders</Link></div><footer className="app-install" data-app-install hidden><button type="button" className="secondary" data-install-app>Download app</button><p data-install-help hidden role="status"/></footer></main>
}
