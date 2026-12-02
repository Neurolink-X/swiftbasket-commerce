// A bundle is a separately stocked, physically assembled selling SKU. Never count the same stock twice.
export const bundleTypes=['Single','Multipack','Combo','Set'] as const;
export const bundleKeys=['listingType','bundleContents'];
export function bundleEntries(raw:string){return raw.split(/\r?\n/).map(s=>s.trim()).filter(Boolean).map(line=>{const m=line.match(/^([1-9]\d{0,3})\s*[x×]\s*(.{2,80})$/i);return m?{quantity:Number(m[1]),name:m[2].trim()}:null})}
export function bundleError(specs:Record<string,string>){const type=specs.listingType||'Single',contents=specs.bundleContents||'';if(!(bundleTypes as readonly string[]).includes(type))return 'Choose a valid listing type.';if(type==='Single')return contents?'Clear bundle contents for a single item.':null;
 const rows=bundleEntries(contents);if(rows.length<1||rows.length>8||rows.some(r=>!r))return 'Enter 1–8 component lines as quantity x item name (e.g. 2 x Cotton socks).';
 const entries=rows.filter((r):r is NonNullable<typeof r>=>!!r);if(new Set(entries.map(r=>r.name.toLowerCase())).size!==entries.length)return 'Combine duplicate component lines.';
 const total=entries.reduce((n,r)=>n+r.quantity,0);if(total<2||total>1000)return 'A bundle must contain 2–1000 pieces.';
 if(type==='Multipack'&&entries.length!==1)return 'A multipack contains identical items; choose Combo or Set for different items.';
 if(type==='Combo'&&entries.length<2)return 'A combo contains at least two different items.';
 return null;
}
export function bundleLabel(raw:unknown){try{const s=typeof raw==='string'?JSON.parse(raw):raw as any;return s&&['Multipack','Combo','Set'].includes(s.listingType)?s.listingType:''}catch{return ''}}
export function bundleOrderName(p:{name:string;specifications?:unknown}){const label=bundleLabel(p.specifications);if(!label)return p.name;const s=typeof p.specifications==='string'?JSON.parse(p.specifications):p.specifications as any;return p.name+' · '+label+' ('+String(s.bundleContents||'').split(/\r?\n/).join('; ')+')'}
