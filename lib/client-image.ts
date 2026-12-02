/** Product photos target 30 KiB; preserve detail over an artificial hard size cap. */
import {safeImageSize,imageDimensions} from './image-dimensions';
const allowed=['image/jpeg','image/png','image/webp'];
export async function optimizeUpload(file:File,hero=false):Promise<File>{
 if(!allowed.includes(file.type)||file.size<1||file.size>12*1024*1024)throw Error('Choose a JPEG, PNG or WebP image up to 12 MB. Convert HEIC photos to JPEG first.');
 const header=new Uint8Array(await file.slice(0,1024*1024).arrayBuffer());if(!safeImageSize(header,file.type,8192,24000000))throw Error('Invalid or oversized image. Use a still image under 24 megapixels.');
 const dims=imageDimensions(header,file.type)!;const target=(hero?420:30)*1024,max=hero?1600:960;
 if(file.size<=target&&Math.max(dims.width,dims.height)<=max)return file;
 let bitmap:ImageBitmap|undefined,img:HTMLImageElement|undefined,url:string|undefined,canvas:HTMLCanvasElement|undefined;
 try{
  if(typeof createImageBitmap==='function'){try{bitmap=await createImageBitmap(file)}catch{/* Safari or decoder fallback */}}
  if(!bitmap){url=URL.createObjectURL(file);img=new Image();await new Promise<void>((resolve,reject)=>{img!.onload=()=>resolve();img!.onerror=()=>reject(Error('This photo could not be decoded. Try another JPEG or PNG.'));img!.src=url!})}
  const source=bitmap||img!,width=bitmap?.width||img!.naturalWidth,height=bitmap?.height||img!.naturalHeight;
  if(!width||!height||width*height>24000000)throw Error('Image exceeds 24 megapixels.');
  canvas=document.createElement('canvas');let best:Blob|null=null;
  const edges=hero?[1600,1280,960]:[960,800,640,512];
  for(const edge of edges){const ratio=Math.min(1,edge/Math.max(width,height));canvas.width=Math.max(1,Math.round(width*ratio));canvas.height=Math.max(1,Math.round(height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image optimization unavailable.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.imageSmoothingQuality='high';ctx.drawImage(source,0,0,canvas.width,canvas.height);
   for(const quality of (hero?[.85,.75,.65]:[.84,.74,.64,.54])){let blob=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,'image/webp',quality));if(blob?.type!=='image/webp')blob=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,'image/jpeg',quality));if(!blob||!allowed.includes(blob.type))continue;if(!best||blob.size<best.size)best=blob;if(blob.size<=target)return new File([blob],file.name.replace(/\.[^.]+$/,'')+(blob.type==='image/webp'?'.webp':'.jpg'),{type:blob.type});}
  }
  if(best&&best.size<=(hero?600:100)*1024)return new File([best],file.name.replace(/\.[^.]+$/,'')+(best.type==='image/webp'?'.webp':'.jpg'),{type:best.type});
  throw Error('Photo is too detailed for a lightweight upload. Crop empty background or choose a simpler clear photo.');
 }finally{bitmap?.close();if(url)URL.revokeObjectURL(url);if(canvas){canvas.width=0;canvas.height=0}}
}
