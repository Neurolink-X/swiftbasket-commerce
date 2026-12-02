/** Shared seller field definitions. Each listing is an independently stocked SKU. */
export type SpecField={key:string;label:string;example:string};
const field=(key:string,label:string,example:string):SpecField=>({key,label,example});
const box=[field('length','Length (cm)','30'),field('width','Width (cm)','20'),field('height','Height (cm)','15'),field('ply','Ply','5'),field('material','Material','Kraft board'),field('pack','Pieces per pack','10')];
const clothing=[field('audience','Department / audience','Men, Women, Kids, Unisex'),field('type','Garment / shoe type','Shirt'),field('size','Size','M'),field('colour','Colour','Navy'),field('material','Fabric','Cotton'),field('fit','Fit','Regular')];
const jewellery=[field('type','Jewellery type','Ring'),field('metal','Metal','Gold'),field('purity','Purity','22K'),field('weight','Weight (g)','2.5'),field('size','Size','12'),field('certificate','Seller certificate reference','Optional reference')];
const gifts=[field('occasion','Occasion','Birthday'),field('recipient','Recipient','Friend'),field('contents','Contents','Mug and card'),field('customisation','Available customisation','Contact seller for options')];
const electronics=[field('brand','Brand','Manufacturer'),field('model','Model','Model number'),field('compatibility','Compatibility','USB-C'),field('warranty','Warranty','Seller warranty details')];
const grocery=[field('weight','Net quantity','500 g'),field('ingredients','Ingredients','Listed on pack'),field('storage','Storage','Store cool and dry')];
export const specFields:Record<string,SpecField[]>={
 'Corrugated boxes':box,'Packaging supplies':box,'Disposable plates':[field('diameter','Diameter (cm)','25'),field('material','Material','Paper'),field('pack','Pieces per pack','50')],
 Fashion:clothing,Footwear:clothing,'Bags & accessories':[field('colour','Colour','Black'),field('material','Material','Canvas'),field('capacity','Capacity','20 L')],
 Jewellery:jewellery,'Watches & accessories':jewellery,Gifts:gifts,'Personalised gifts':gifts,'Flowers & occasions':gifts,
 Electronics:electronics,'Mobiles & accessories':electronics,Appliances:electronics,
 Groceries:grocery,'Dairy & breakfast':grocery,'Snacks & drinks':grocery,
 Beauty:[field('volume','Volume','50 ml'),field('ingredients','Ingredients','See label'),field('suitability','Suitability','Normal skin')],
 'Home & living':[field('dimensions','Dimensions','40 × 30 cm'),field('material','Material','Wood'),field('colour','Colour','Natural')],
 'Sports & fitness':[field('sport','Sport','Cricket'),field('size','Size','Adult'),field('material','Material','Wood')],
 'Books & toys':[field('edition','Edition / model','2026 edition'),field('language','Language','English'),field('age','Age guidance','8+')],
 'Stationery & craft':[field('material','Material','Paper'),field('pack','Pack size','12 pieces')],
 'Travel & more':[field('capacity','Capacity','35 L'),field('dimensions','Dimensions','50 × 30 cm')],
 'Pet supplies':[field('animal','Animal type','Dog'),field('size','Size','Medium'),field('material','Material','Nylon')]
};
export const wholesaleCategory=(category:string)=>['Corrugated boxes','Packaging supplies','Disposable plates'].includes(category);
export const maxQuantity=(category:string)=>wholesaleCategory(category)?1000:20;
export function readSpecs(raw:unknown):Record<string,string>{try{const x=typeof raw==='string'?JSON.parse(raw):raw;return x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).filter(([,v])=>typeof v==='string')) as Record<string,string>:{};}catch{return {}}}
export function unitPrice(p:{price:number;bulk_min?:number;bulk_price?:number;bulk_min2?:number;bulk_price2?:number;bulk_min3?:number;bulk_price3?:number},qty:number){return p.bulk_min3&&p.bulk_price3&&qty>=p.bulk_min3?p.bulk_price3:p.bulk_min2&&p.bulk_price2&&qty>=p.bulk_min2?p.bulk_price2:p.bulk_min&&p.bulk_price&&qty>=p.bulk_min?p.bulk_price:p.price}
