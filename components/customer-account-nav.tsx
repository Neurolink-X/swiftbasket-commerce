'use client';
import Link,{useLinkStatus} from 'next/link';
import {ArrowLeft,ChevronRight,ShoppingBag,Heart,MapPin,LifeBuoy,UserRound,ShieldCheck,Bell,Wallet,Package,FileText,Store,ClipboardList,RotateCcw} from 'lucide-react';
import {accountHref,type AccountSection} from '../lib/account-navigation';
const groups=[
 {title:'Shopping essentials',quick:true,items:[['orders','Orders',ShoppingBag],['wishlist','Wishlist',Heart],['support','Help centre',LifeBuoy],['addresses','Addresses',MapPin]]},
 {title:'Account settings',items:[['profile','Edit profile',UserRound],['security','Login & security',ShieldCheck],['notifications','Notifications',Bell],['payments','Payment history',Wallet],['privacy','Privacy & data',ShieldCheck]]},
 {title:'Shopping & support',items:[['returns','Returns & exchanges',RotateCcw],['product-requests','Request a product',Package],['listing-reports','Listing reports',ClipboardList],['rfqs','Trade quotations',FileText],['business','Business profile',Store]]}
] as const;
function Pending(){const {pending}=useLinkStatus();return pending?<span className="sb-link-pending" aria-label="Opening section" role="status"/>:null}
export default function CustomerAccountNav({home,section}:{home:boolean;section:string}){
 return <><Link href="/" prefetch={false} className="account-store-link"><ArrowLeft size={18}/><span>Back to shop</span><Pending/></Link><Link href="/account" prefetch={false} className="account-home-link"><ArrowLeft size={19}/><span>{home?'Account home':'My account'}</span><Pending/></Link><nav className="account-nav" aria-label="Workspace navigation">{groups.map(g=><section key={g.title} className={'account-nav-group'+('quick' in g?' account-quick':'')}><h2>{g.title}</h2><div>{g.items.map(([key,label,Icon])=><Link key={key} href={accountHref(key as AccountSection)} prefetch={false} aria-current={!home&&section===key?'page':undefined} className={!home&&section===key?'active':''}><Icon size={20} strokeWidth={1.8}/><span>{label}</span><ChevronRight className="account-chevron" size={16}/><Pending/></Link>)}</div></section>)}</nav></>
}
