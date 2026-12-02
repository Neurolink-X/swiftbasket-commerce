import {ApiError,integer,pin,text} from './domain';
import {readSpecs} from './product-specifications';
export const BOX_MARKER='[BOX-CONFIG-V1] ';
export type BoxConfig={length:number;width:number;height:number;ply:string;material:string;dimensionBasis:string;boxType:string;printing:string;quantity:number;pin:string;notes:string;purpose:'production'|'sample'};
export function boxConfig(raw:any):BoxConfig{
 const dim=(v:unknown,label:string)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<1||v>300||Math.abs(v*100-Math.round(v*100))>1e-7)throw new ApiError(400,label+' must be 1–300 cm, up to two decimal places.');return v};
 const ply=text(raw.ply,'Ply',1,1);if(!['2','3','5','7','9'].includes(ply))throw new ApiError(400,'Choose a valid ply.');
 const dimensionBasis=text(raw.dimensionBasis,'Dimension basis');if(!['Internal dimensions','External dimensions'].includes(dimensionBasis))throw new ApiError(400,'Choose the dimension basis.');
 const purpose=raw.purpose;if(purpose!=='production'&&purpose!=='sample')throw new ApiError(400,'Choose an enquiry type.');
 return {length:dim(raw.length,'Length'),width:dim(raw.width,'Width'),height:dim(raw.height,'Height'),ply,material:text(raw.material,'Material',1,80),dimensionBasis,boxType:text(raw.boxType,'Box style',1,80),printing:text(raw.printing,'Printing',1,80),quantity:integer(raw.quantity,'Boxes',1,100000),pin:pin(raw.pin),notes:text(raw.notes||'No additional requirements','Requirements',1,500),purpose};
}
export function encodeBox(c:BoxConfig,group:string){return BOX_MARKER+JSON.stringify({group,config:c})}
export function decodeBox(notes:string):{group:string;config:BoxConfig}|null{if(!notes.startsWith(BOX_MARKER))return null;try{const r=JSON.parse(notes.slice(BOX_MARKER.length));return {group:text(r.group,'Request group',1,80),config:boxConfig(r.config)}}catch{throw new ApiError(409,'Custom specification record is invalid. Contact support.')}}
export function matchingBox(p:any,c:BoxConfig){const s=readSpecs(p.specifications),pack=Number(s.pack),same=(a:unknown,b:string)=>typeof a==='string'&&a.trim().toLowerCase()===b.trim().toLowerCase();return p.category==='Corrugated boxes'&&p.mode==='shop'&&!p.sample&&Number.isSafeInteger(pack)&&pack>=1&&c.quantity%pack===0&&c.quantity/pack>=(p.minimum||1)&&Number(s.length)===c.length&&Number(s.width)===c.width&&Number(s.height)===c.height&&s.ply===c.ply&&same(s.dimensionBasis,c.dimensionBasis)&&same(s.material,c.material)&&same(s.boxType,c.boxType)&&same(s.printing,c.printing)?c.quantity/pack:null}
