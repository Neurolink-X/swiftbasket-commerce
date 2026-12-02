/** Bounded, portable catalogue search. No paid API, raw user SQL or unbounded fuzzy scans. */
export const searchDocument="LOWER(COALESCE(p.name,'') || ' ' || COALESCE(p.category,'') || ' ' || COALESCE(p.size,'') || ' ' || COALESCE(p.description,'') || ' ' || COALESCE(p.specifications,''))";
const groups=[
 ['rice','chawal','चावल'],['flour','atta','aata','आटा'],['milk','doodh','दूध'],['curd','dahi','दही'],['paneer','पनीर'],['ghee','घी'],['oil','tel','तेल'],['sugar','chini','चीनी'],['salt','namak','नमक'],['lentils','dal','daal','दाल'],['turmeric','haldi','हल्दी'],['cumin','jeera','जीरा'],['chilli','mirch','मिर्च','chili'],['coriander','dhania','धनिया'],['spices','masala','मसाला','मसाले'],['potato','aloo','आलू'],['onion','pyaz','प्याज'],['tomato','tamatar','टमाटर'],['avocado'],['headphones','headphone','earphones','earphone'],['mobile','phone','smartphone','मोबाइल'],['charger','चार्जर'],['shirt','shirts','शर्ट'],['tshirt','t-shirt','tee','टीशर्ट'],['shoes','shoe','जूते'],['saree','sari','साड़ी'],['book','books','kitab','किताब'],['corrugated','carton','कार्टन'],['box','boxes','डिब्बा'],['jewellery','jewelry','आभूषण'],['notebook','copy','कॉपी'],['soap','sabun','साबुन']
];
const dict=new Map(groups.flatMap(g=>g.map(w=>[w,g] as const)));
const asciiWords=[...dict.keys()].filter(x=>/^[a-z]+$/.test(x));
const clean=(q:string)=>q.normalize('NFKC').toLowerCase().trim();
export const likePattern=(s:string)=>s.replace(/[\\%_]/g,'\\$&');
function distance(a:string,b:string){let prev=Array.from({length:b.length+1},(_,i)=>i),older=prev;for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++){row[j]=Math.min(row[j-1]+1,prev[j]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],older[j-2]+1)}older=prev;prev=row}return prev[b.length]}
export function catalogueSearch(raw:string){
 const query=clean(raw),words=[...new Set(query.match(/[\p{L}\p{M}\p{N}]+(?:[-'][\p{L}\p{M}\p{N}]+)*/gu)||[])].slice(0,8);
 const args:string[]=[],clauses:string[]=[],terms:string[][]=[],corrections:Record<string,string>={};
 // Prefer literal terms, allow curated equivalents, and only correct a unique close dictionary concept.
 for(const word of words){let g=dict.get(word);if(!g&&/^[a-z]{5,25}$/.test(word)){const hits=asciiWords.filter(x=>Math.abs(x.length-word.length)<=1&&distance(word,x)===1);const concepts=[...new Set(hits.map(x=>dict.get(x)!))];if(concepts.length===1){g=concepts[0];corrections[word]=g[0]}}
 const variants=[...new Set([word,...(g||[])])].slice(0,6);
 terms.push(variants);
 clauses.push('('+variants.map(v=>{args.push('%'+likePattern(v)+'%');return searchDocument+" LIKE ? ESCAPE '\\'"}).join(' OR ')+')');
 }
 const rankArgs=[query,likePattern(query)+'%', '%'+likePattern(query)+'%'];
 const rank="CASE WHEN LOWER(p.name)=? THEN 0 WHEN LOWER(p.name) LIKE ? ESCAPE '\\' THEN 1 WHEN LOWER(p.name) LIKE ? ESCAPE '\\' THEN 2 ELSE 3 END,CASE WHEN p.sample=0 THEN 0 ELSE 1 END,CASE WHEN p.stock>=p.minimum THEN 0 ELSE 1 END,p.created_at DESC,p.id";
 return {terms,where:words.length?clauses.join(' AND '):'1=0',args,rank,rankArgs,corrections,limited:query.match(/[\p{L}\p{M}\p{N}]+(?:[-'][\p{L}\p{M}\p{N}]+)*/gu)?.length!>8};
}

// A small, deterministic price-intent parser. No inference from product model numbers or units.
export function searchIntent(raw:string){
 let query=raw.normalize('NFKC').trim().slice(0,100),maxPrice:string|undefined,minPrice:string|undefined;
 const patterns=[
 {kind:'max',re:/(?:^|\s)(?:under|below|less than|upto|up to)\s*(?:₹|rs\.?\s*|inr\s*)?(\d{1,7})(?:\s*(?:rupees|rs\.?))?(?=\s|$)/i},
 {kind:'max',re:/(?:^|\s)(?:₹|rs\.?\s*|inr\s*)?(\d{1,7})\s*(?:ke andar|se kam|के अंदर|से कम|तक)(?=\s|$)/i},
 {kind:'min',re:/(?:^|\s)(?:above|over|more than)\s*(?:₹|rs\.?\s*|inr\s*)?(\d{1,7})(?:\s*(?:rupees|rs\.?))?(?=\s|$)/i}
 ];
 for(const {kind,re} of patterns){const m=query.match(re);if(!m)continue;const price=Number(m[1])*100;if(price>100000000)continue;if(kind==='max')maxPrice=String(price);else minPrice=String(price);query=query.replace(re,' ').replace(/\s+/g,' ').trim()}
 return {query,minPrice,maxPrice};
}
