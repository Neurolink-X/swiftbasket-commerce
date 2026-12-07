import {ImageResponse} from 'next/og';
import {requestPlatform} from '../../../lib/request-platform';
import {brandColor,brandRibbon,brandBasket} from '../../../lib/brand-mark';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{size:string}>}){
 const {size}=await params;if(size!=='192.png'&&size!=='512.png')return new Response('Not found',{status:404});
 const n=parseInt(size),s=await requestPlatform(),color=brandColor(s);
 return new ImageResponse(<div style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',height:'100%',background:color}}><svg width={Math.round(n*.72)} height={Math.round(n*.72)} viewBox="0 0 64 64"><path d={brandRibbon} fill="none" stroke="white" strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round"/><path d={brandBasket} fill="none" stroke="#d7f69b" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/></svg></div>,{width:n,height:n,headers:{'cache-control':'no-cache'}});
}
