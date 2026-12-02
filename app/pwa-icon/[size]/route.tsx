import {ImageResponse} from 'next/og';
import {requestPlatform} from '../../../lib/request-platform';
import {actionAccent} from '../../../lib/store-theme';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{size:string}>}){const {size}=await params;if(size!=='192.png'&&size!=='512.png')return new Response('Not found',{status:404});const n=parseInt(size),s=await requestPlatform(),letter=(Array.from(s.brandName)[0]||'S').toUpperCase();return new ImageResponse(<div style={{display:'flex',alignItems:'center',justifyContent:'center',width:'100%',height:'100%',background:actionAccent(s.accent),color:'white',fontSize:Math.round(n*.51),fontWeight:700}}>{letter}</div>,{width:n,height:n,headers:{'cache-control':'no-cache'}})}
