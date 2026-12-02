import {ApiError} from './domain';
/** Only these public reads are independent of the signed-in identity. */
export function publicRead(method:string,path:string[]){return method==='GET'&&((path.length===1&&['platform','offers','health','recommendations','frequently-bought','product-clips','vendors','products'].includes(path[0]))||(path.length===2&&path[0]==='products')||(path.length===3&&path[0]==='products'&&path[2]==='price-history')||(path.length===2&&path[0]==='boxes'&&path[1]==='suppliers')||(path.length===2&&path[0]==='catalogue'&&path[1]==='schema'))}
export async function boundedJson(request:Request,limit=65536){
 const advertised=request.headers.get('content-length');if(advertised&&Number(advertised)>limit)throw new ApiError(413,'Request is too large.');
 if(!request.body)throw new ApiError(400,'Invalid JSON request.');
 const reader=request.body.getReader(),decoder=new TextDecoder('utf-8',{fatal:true});let size=0,raw='';
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel().catch(()=>{});throw new ApiError(413,'Request is too large.')}raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();const b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))throw new ApiError(400,'Request must be an object.');return b}catch(e){if(e instanceof ApiError)throw e;throw new ApiError(400,'Invalid JSON request.')}finally{reader.releaseLock()}
}
/** File signature verification supplements MIME and size checks; not malware scanning. */
export function validImageSignature(bytes:Uint8Array,mime:string){if(mime==='image/jpeg')return bytes.length>=4&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255;if(mime==='image/png')return bytes.length>=8&&[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b);if(mime==='image/webp')return bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP';return false}
