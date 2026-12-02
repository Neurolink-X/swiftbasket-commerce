/** Compress one upload at a time. Never retain image bitmaps or data URLs. */
import {safeImageSize} from './image-dimensions';
const allowed=['image/jpeg','image/png','image/webp'];
export async function optimizeUpload(file:File,hero=false):Promise<File>{
 if(!allowed.includes(file.type)||file.size<1||file.size>12*1024*1024)throw Error('Choose a JPEG, PNG or WebP image up to 12 MB.');
 const header=new Uint8Array(await file.slice(0,1024*1024).arrayBuffer());if(!safeImageSize(header,file.type,8192,24000000))throw Error('Invalid or oversized image. Use a still image under 24 megapixels.');
 if(typeof createImageBitmap!=='function'){if(file.size<=2*1024*1024&&safeImageSize(header,file.type,2048,4194304))return file;throw Error('This browser cannot resize the image. Choose a file under 2 MB.')}
 const bitmap=await createImageBitmap(file);let canvas:HTMLCanvasElement|undefined;
 try{if(bitmap.width*bitmap.height>24000000)throw Error('Image exceeds 24 megapixels. Resize it first.');const max=hero?1600:1200,ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));if(ratio===1&&file.size<=160*1024)return file;canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*ratio));canvas.height=Math.max(1,Math.round(bitmap.height*ratio));const ctx=canvas.getContext('2d');if(!ctx)throw Error('Image optimization unavailable.');ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
 let blob:Blob|null=null;for(const quality of [.82,.72,.62]){blob=await new Promise<Blob|null>(resolve=>canvas!.toBlob(resolve,'image/webp',quality));if(blob&&blob.size<=(hero?420:260)*1024)break}
 if(blob&&blob.type==='image/webp'&&blob.size<=2*1024*1024&&(blob.size<file.size||ratio<1))return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.webp',{type:'image/webp'});
 if(ratio===1&&file.size<=2*1024*1024)return file;throw Error('Image could not be compressed safely. Choose a smaller image.');
 }finally{bitmap.close();if(canvas){canvas.width=0;canvas.height=0}}
}
