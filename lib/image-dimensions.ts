/** Header-only, bounded image dimension checks. No decoder or third-party dependency. */
export type ImageSize={width:number;height:number};
export function imageDimensions(b:Uint8Array,mime:string):ImageSize|null{
 const n=b.length,v=new DataView(b.buffer,b.byteOffset,n),ascii=(i:number,s:string)=>i+s.length<=n&&[...s].every((c,k)=>b[i+k]===c.charCodeAt(0)),size=(width:number,height:number)=>width>0&&height>0?{width,height}:null;
 if(mime==='image/png'){if(n<33||![137,80,78,71,13,10,26,10].every((x,i)=>b[i]===x)||v.getUint32(8)!==13||!ascii(12,'IHDR'))return null;return size(v.getUint32(16),v.getUint32(20))}
 if(mime==='image/jpeg'){if(n<4||b[0]!==255||b[1]!==216)return null;let i=2;while(i<n){if(b[i++]!==255)return null;while(i<n&&b[i]===255)i++;if(i>=n)return null;const marker=b[i++];if(marker===217||marker===218||marker===0)return null;if(marker===1||marker>=208&&marker<=215)continue;if(i+2>n)return null;const len=v.getUint16(i);if(len<2||i+len>n)return null;if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)){if(len<8)return null;return size(v.getUint16(i+5),v.getUint16(i+3))}i+=len}return null}
 if(mime==='image/webp'){if(n<30||!ascii(0,'RIFF')||!ascii(8,'WEBP'))return null;if(ascii(12,'VP8X')){if(v.getUint32(16,true)!==10||b[20]&2)return null;const u24=(i:number)=>b[i]|b[i+1]<<8|b[i+2]<<16;return size(1+u24(24),1+u24(27))}if(ascii(12,'VP8 ')){if(v.getUint32(16,true)<10||b[23]!==157||b[24]!==1||b[25]!==42)return null;return size(v.getUint16(26,true)&16383,v.getUint16(28,true)&16383)}if(ascii(12,'VP8L')){if(v.getUint32(16,true)<5||b[20]!==47)return null;const x=v.getUint32(21,true);return size((x&16383)+1,((x>>>14)&16383)+1)}}
 return null;
}
export function safeImageSize(b:Uint8Array,mime:string,maxEdge:number,maxPixels:number){const d=imageDimensions(b,mime);return !!d&&Math.max(d.width,d.height)<=maxEdge&&d.width*d.height<=maxPixels}
