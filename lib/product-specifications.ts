import {bookGenres,bookFormats,bookLanguages,bookConditions} from './book-catalogue';
import {bundleTypes} from './product-bundles';
/** Shared seller field definitions. Each listing is an independently stocked SKU. */
export type SpecField={key:string;label:string;example:string;options?:string[]};
const field=(key:string,label:string,example:string,options?:string[]):SpecField=>({key,label,example,options});
const box=[field('length','Length (cm)','30'),field('width','Width (cm)','20'),field('height','Height (cm)','15'),field('ply','Ply','5',['2','3','5','7','9']),field('material','Material','Kraft board'),field('pack','Pieces per pack','10'),field('gsm','Paper GSM','150'),field('burst','Bursting strength (seller-stated)','12 kg/cm²'),field('flute','Flute profile','B / C / BC'),field('boxType','Box style','Regular slotted carton'),field('printing','Printing / branding','Plain or custom print'),field('leadTime','Dispatch lead time','3 business days'),field('dimensionBasis','Dimension basis','Internal dimensions',['Internal dimensions','External dimensions'])];
const clothing=[field('audience','Department / audience','Unisex',['Men','Women','Kids','Unisex']),field('type','Garment / shoe type','Shirt'),field('size','Size','M'),field('colour','Colour','Navy'),field('material','Fabric','Cotton'),field('fit','Fit','Regular'),field('sizeSystem','Size system','IN / UK / EU / US'),field('care','Wash / care instructions','Gentle machine wash'),field('brand','Brand','Manufacturer or label'),field('measurements','Measurements / size chart','Chest 38 in, length 27 in')];
const jewellery=[field('type','Jewellery type','Ring'),field('metal','Metal','Gold'),field('purity','Purity','22K'),field('weight','Weight (g)','2.5'),field('size','Size','12'),field('certificate','Seller certificate reference','Optional reference'),field('hallmark','Hallmark / HUID (where applicable)','Seller-provided reference'),field('stone','Stone / gemstone details','None'),field('making','Making charge disclosure','Included in listed price'),field('metalRate','Applied metal rate (₹/g)','Owner-entered rate'),field('rateDate','Rate date','YYYY-MM-DD'),field('rateSource','Rate source','Supplier quotation'),field('netMetalWeight','Net metal weight (g)','2.5'),field('priceBreakdown','Price breakdown','Metal, making and other applicable charges'),field('finish','Finish','Polished'),field('care','Care instructions','Store separately')];
const gifts=[field('occasion','Occasion','Birthday'),field('recipient','Recipient','Friend'),field('contents','Contents','Mug and card'),field('customisation','Available customisation','Contact seller for options')];
const electronics=[field('brand','Brand','Manufacturer'),field('model','Model','Model number'),field('compatibility','Compatibility','USB-C'),field('warranty','Warranty','Seller warranty details')];
const grocery=[field('weight','Net quantity','500 g'),field('ingredients','Ingredients','Listed on pack'),field('storage','Storage','Store cool and dry')];
export const specFields:Record<string,SpecField[]>={
 'Corrugated boxes':box,'Packaging supplies':box,'Disposable plates':[field('diameter','Diameter (cm)','25'),field('material','Material','Paper'),field('pack','Pieces per pack','50')],
 Fashion:clothing,Footwear:clothing,'Bags & accessories':[field('colour','Colour','Black'),field('material','Material','Canvas'),field('capacity','Capacity','20 L')],
 Jewellery:jewellery,'Watches & accessories':[field('brand','Brand','Manufacturer'),field('type','Watch / accessory type','Analog watch'),field('material','Material','Steel'),field('size','Size','40 mm'),field('warranty','Warranty','Seller warranty details'),field('metal','Metal (if applicable)','Steel'),field('purity','Purity (if applicable)','925'),field('weight','Weight (g)','50'),field('certificate','Seller certificate reference','Optional reference')],Gifts:gifts,'Personalised gifts':gifts,'Flowers & occasions':gifts,
 Electronics:electronics,'Mobiles & accessories':electronics,Appliances:electronics,
 Groceries:[field('productType','Grocery type','Spices & masala',['Spices & masala','Grains & pulses','Flour & staples','Oil & ghee','Dry fruits & nuts','Fresh produce','Other groceries']),...grocery,field('manufacturer','Manufacturer / packer','Name as on label'),field('foodLicence','FSSAI licence / registration (where applicable)','As on package'),field('origin','Country of origin','India'),field('shelfLife','Shelf life / best before','As on package'),field('allergens','Allergen disclosure','As on label')],'Dairy & breakfast':grocery,'Snacks & drinks':grocery,
 Beauty:[field('volume','Volume','50 ml'),field('ingredients','Ingredients','See label'),field('suitability','Suitability','Normal skin')],
 'Home & living':[field('dimensions','Dimensions','40 × 30 cm'),field('material','Material','Wood'),field('colour','Colour','Natural')],
 'Sports & fitness':[field('sport','Sport','Cricket'),field('size','Size','Adult'),field('material','Material','Wood')],
 Books:[field('author','Author / editor','Author or organisation'),field('publisher','Publisher / imprint','Publisher name'),field('isbn','ISBN-10 or ISBN-13 (if assigned)','9780141439518'),field('genre','Genre / subject','Fiction',bookGenres),field('format','Physical format','Paperback',bookFormats),field('language','Language','English',bookLanguages),field('languageDetail','Additional language detail','Urdu / Tamil / Marathi'),field('condition','Book condition','New',bookConditions),field('edition','Edition','First edition'),field('publicationYear','Publication year','2025'),field('pages','Page count','320'),field('series','Series / volume','Volume 1'),field('curriculum','Board / exam / course','CBSE / JEE / UPSC'),field('conditionNotes','Condition / missing components','No markings or missing pages')],
 'Books & toys':[field('edition','Edition / model','2026 edition'),field('language','Language','English'),field('age','Age guidance','8+')],
 'Stationery & craft':[field('material','Material','Paper'),field('pack','Pack size','12 pieces')],
 'Travel & more':[field('capacity','Capacity','35 L'),field('dimensions','Dimensions','50 × 30 cm')],
 'Pet supplies':[field('animal','Animal type','Dog'),field('size','Size','Medium'),field('material','Material','Nylon')]
};
for(const category of Object.keys(specFields))specFields[category]=[...specFields[category],field('listingType','Listing type','Single',[...bundleTypes]),field('bundleContents','Items included per selling unit','2 x Cotton socks')];
export const wholesaleCategory=(category:string)=>['Corrugated boxes','Packaging supplies','Disposable plates'].includes(category);
export const maxQuantity=(category:string)=>wholesaleCategory(category)?1000:20;
export function readSpecs(raw:unknown):Record<string,string>{try{const x=typeof raw==='string'?JSON.parse(raw):raw;return x&&typeof x==='object'&&!Array.isArray(x)?Object.fromEntries(Object.entries(x).filter(([,v])=>typeof v==='string')) as Record<string,string>:{};}catch{return {}}}
export function unitPrice(p:{price:number;bulk_min?:number;bulk_price?:number;bulk_min2?:number;bulk_price2?:number;bulk_min3?:number;bulk_price3?:number},qty:number){return p.bulk_min3&&p.bulk_price3&&qty>=p.bulk_min3?p.bulk_price3:p.bulk_min2&&p.bulk_price2&&qty>=p.bulk_min2?p.bulk_price2:p.bulk_min&&p.bulk_price&&qty>=p.bulk_min?p.bulk_price:p.price}

/** Required data for new admin-created merchant listings; existing SKUs remain readable. */
export const requiredSpecs:Record<string,string[]>={
 'Corrugated boxes':['length','width','height','ply','material','pack','dimensionBasis'],
 'Packaging supplies':['material','pack'], 'Disposable plates':['diameter','material','pack'],
 Fashion:['audience','type','size','colour','material'],Footwear:['audience','type','size','colour','sizeSystem'],
 'Bags & accessories':['material','colour'],Jewellery:['type','metal','purity','weight','size'],
 'Watches & accessories':['brand','type','material'],Gifts:['occasion','contents'],'Personalised gifts':['occasion','contents','customisation'],'Flowers & occasions':['occasion','contents'],
 Electronics:['brand','model','warranty'],'Mobiles & accessories':['brand','model','compatibility'],Appliances:['brand','model','warranty'],
 Groceries:['weight','ingredients','storage'],'Dairy & breakfast':['weight','storage'],'Snacks & drinks':['weight','ingredients'],
 Beauty:['volume','ingredients'],'Home & living':['dimensions','material'],'Sports & fitness':['sport','size'],Books:['author','publisher','genre','format','language','condition','edition'],'Books & toys':['edition','age'],'Stationery & craft':['material','pack'],'Travel & more':['capacity','dimensions'],'Pet supplies':['animal','size']
};
export function missingSpecs(category:string,raw:unknown){const specs=readSpecs(raw);return (requiredSpecs[category]||[]).filter(k=>!specs[k]?.trim())}

export function listingUnit(category:string){if(category==='Books')return {label:'Edition / binding label',example:'Paperback · English · 2025 edition'};if(category==='Corrugated boxes')return {label:'Selling unit / pack description',example:'Pack of 10 boxes · 30 × 20 × 15 cm'};if(wholesaleCategory(category))return {label:'Selling unit / pack description',example:'Pack of 50 pieces'};if(category==='Fashion'||category==='Footwear')return {label:'Variant / size label',example:'M · Navy'};if(category==='Jewellery')return {label:'Size / piece description',example:'Ring size 12 · 1 piece'};if(['Groceries','Dairy & breakfast','Snacks & drinks'].includes(category))return {label:'Selling pack / net quantity',example:'500 g pack'};return {label:'Selling unit / variant description',example:'1 piece · Standard'};}
export function listingMode(category:string,modes:string[],existing?:string){if(existing&&modes.includes(existing))return existing;const preferred=['Groceries','Dairy & breakfast','Snacks & drinks'].includes(category)?'quick':'shop';return modes.includes(preferred)?preferred:modes[0]||'';}

/** Customer facets use the exact same keys and labels as seller listing forms.
 * Free-form fields accept exact seller values rather than inventing catalogue availability. */
const suggested:Record<string,string[]>={size:['XS','S','M','L','XL','XXL','6','7','8','9','10','11'],colour:['Black','White','Navy','Blue','Red'],metal:['Gold','Silver','Platinum'],purity:['18K','22K','24K','925']};
const facetPriority:Record<string,string[]>={Fashion:['audience','size','colour','material','type'],Footwear:['audience','size','colour','sizeSystem','type'],Books:['genre','format','language','condition','author'],Jewellery:['metal','purity','type','weight','size'],'Corrugated boxes':['ply','dimensionBasis','length','width','height'],'Packaging supplies':['material','pack','length','width'],'Disposable plates':['material','diameter','pack']};
export function catalogueSchema(categories:string[],modes:string[]){
 return Object.fromEntries(categories.filter(c=>Object.hasOwn(specFields,c)).map(category=>{
  const fields=specFields[category],keys=facetPriority[category]||requiredSpecs[category]||[];
  const facets=keys.map(key=>fields.find(f=>f.key===key)).filter((f):f is SpecField=>!!f).map(f=>({key:f.key,label:f.label,options:f.options||suggested[f.key]||[],fixed:!!f.options}));
  return [category,{fields,required:requiredSpecs[category]||[],facets,unit:listingUnit(category),modes,wholesale:wholesaleCategory(category)}];
 }));
}
