import {ApiError} from './domain';
import {specFields,readSpecs} from './product-specifications';
export const internalSku=(id:string)=>'SB-'+id.toUpperCase();
export const csvCell=(value:unknown)=>{let s=String(value??'');if(/^[\s]*[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export const csvEncode=(rows:unknown[][])=>'\uFEFF'+rows.map(row=>row.map(csvCell).join(',')).join('\r\n');
export function csvParse(source:string){
 if(source.length>60000)throw new ApiError(413,'CSV exceeds 60,000 characters.');
 const rows:string[][]=[];let row:string[]=[],cell='',quoted=false,closed=false;
 const push=()=>{row.push(cell);cell='';closed=false};const finish=()=>{push();if(row.some(v=>v.trim()))rows.push(row);row=[]};
 for(let i=0;i<source.length;i++){const c=source[i];if(i===0&&c==='\uFEFF')continue;if(quoted){if(c==='"'){if(source[i+1]==='"'){cell+='"';i++}else{quoted=false;closed=true}}else cell+=c;continue}if(c==='"'&&!cell&&!closed){quoted=true;continue}if(c===','){push();continue}if(c==='\n'||c==='\r'){if(c==='\r'&&source[i+1]==='\n')i++;finish();continue}if(closed||c==='"')throw new ApiError(400,'Invalid CSV quoting.');cell+=c;}
 if(quoted)throw new ApiError(400,'Unclosed CSV quote.');if(cell||row.length||closed)finish();return rows;
}
export const csvFields=['name','category','mode','description','size','price','mrp','stock','image','variantGroup','minimum','bulkMin','bulkPrice','bulkMin2','bulkPrice2','bulkMin3','bulkPrice3','hsn','gallery'];
export function csvHeaders(categories:string[]){return [...csvFields,...[...new Set(categories.flatMap(c=>(specFields[c]||[]).map(s=>'spec_'+s.key)))]]}
export function csvProducts(source:string){
 const [header,...rows]=csvParse(source);if(!header||!rows.length||rows.length>25)throw new ApiError(400,'Import 1–25 product rows per batch.');
 const keys=header.map(k=>k.trim());if(new Set(keys).size!==keys.length||csvFields.slice(0,9).some(k=>!keys.includes(k)))throw new ApiError(400,'Use the template headers, including all core product fields.');
 return rows.map((row,i)=>{if(row.length!==keys.length)throw new ApiError(400,'Row '+(i+2)+' has the wrong number of columns.');const b=Object.fromEntries(keys.map((k,j)=>[k,row[j].trim()]));const amount=(k:string)=>{const v=b[k];if(!v&&!['price','mrp'].includes(k))return 0;if(!/^\d+(\.\d{1,2})?$/.test(v||''))throw new ApiError(400,'Row '+(i+2)+': invalid '+k);return Math.round(Number(v)*100)};const quantity=(k:string,fallback:number)=>{const v=b[k];if(!v)return fallback;if(!/^\d+$/.test(v))throw new ApiError(400,'Row '+(i+2)+': invalid '+k);return Number(v)};return {...b,price:amount('price'),mrp:amount('mrp'),stock:quantity('stock',0),minimum:quantity('minimum',1),bulkMin:quantity('bulkMin',0),bulkPrice:amount('bulkPrice'),bulkMin2:quantity('bulkMin2',0),bulkPrice2:amount('bulkPrice2'),bulkMin3:quantity('bulkMin3',0),bulkPrice3:amount('bulkPrice3'),gallery:(b.gallery||'').split('|').filter(Boolean),specifications:Object.fromEntries(Object.entries(b).filter(([k,v])=>k.startsWith('spec_')&&v).map(([k,v])=>[k.slice(5),v]))}});
}
export function exportProduct(p:any,headers:string[]){const specs=readSpecs(p.specifications);let gallery:string[]=[];try{gallery=JSON.parse(p.gallery||'[]')}catch{}const row:Record<string,unknown>={...p,variantGroup:p.variant_group,price:p.price/100,mrp:p.mrp/100,bulkMin:p.bulk_min,bulkPrice:p.bulk_price/100,bulkMin2:p.bulk_min2,bulkPrice2:p.bulk_price2/100,bulkMin3:p.bulk_min3,bulkPrice3:p.bulk_price3/100,gallery:gallery.join('|'),sku:internalSku(p.id)};return headers.map(k=>k.startsWith('spec_')?specs[k.slice(5)]||'':row[k]??'')}
