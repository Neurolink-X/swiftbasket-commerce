import {ApiError,categories,text,integer,mediaUrl} from './domain';
import {validatePromotions,type PromotionSettings} from './promotions';
import {categoryImages,validateClips,type ProductClip} from './store-media';
import {validateCampaigns,type Campaign} from './home-campaigns';
import {defaultTheme,hexColor,themeStyles,type ThemeSettings} from './store-theme';
import type {DatabaseBinding} from './database';
export const industries={
 grocery:{label:'Grocery & daily essentials',categories:['Groceries','Dairy & breakfast','Snacks & drinks'],headline:'Everyday essentials, all together.',tagline:'Groceries, breakfast and pantry favourites.',accent:'#18664b'},
 fashion:{label:'Clothing & fashion',categories:['Fashion','Footwear','Bags & accessories'],headline:'Your wardrobe. Your style.',tagline:'Discover clothing and everyday fashion.',accent:'#7b3558'},
 electronics:{label:'Electronics & mobiles',categories:['Electronics','Mobiles & accessories','Appliances'],headline:'Upgrade your everyday.',tagline:'Electronics, mobile accessories and appliances.',accent:'#244eb0'},
 beauty:{label:'Beauty & personal care',categories:['Beauty'],headline:'Care for your everyday.',tagline:'Beauty and personal care, in one place.',accent:'#9a3f6c'},
 home:{label:'Home & living',categories:['Home & living'],headline:'Make room for better living.',tagline:'Find practical comforts for your home.',accent:'#79502b'},
 packaging:{label:'Corrugated boxes & packaging',categories:['Corrugated boxes','Packaging supplies','Disposable plates'],headline:'Packaging for your next delivery.',tagline:'Corrugated boxes, packaging supplies and disposable plates.',accent:'#79552e'},
 gifts:{label:'Gifts & occasions',categories:['Gifts','Personalised gifts','Flowers & occasions'],headline:'Make every occasion memorable.',tagline:'Thoughtful gifts, personalised keepsakes and special occasion finds.',accent:'#8b4061'},
 jewellery:{label:'Jewellery & accessories',categories:['Jewellery','Watches & accessories'],headline:'Find your signature sparkle.',tagline:'Explore jewellery and accessories for everyday style and special moments.',accent:'#795522'},
 sports:{label:'Sports & fitness',categories:['Sports & fitness'],headline:'Make your next move.',tagline:'Explore equipment and essentials for an active life.',accent:'#2b526c'},
 books:{label:'Books & reading',categories:['Books','Books & toys','Stationery & craft'],headline:'Your next chapter starts here.',tagline:'Discover books by author, genre, language and edition.',accent:'#66518a'},
 travel:{label:'Travel & lifestyle',categories:['Travel & more','Bags & accessories'],headline:'Ready for the next journey.',tagline:'Discover travel and everyday carry essentials.',accent:'#36636b'},
 pets:{label:'Pet supplies',categories:['Pet supplies'],headline:'Little things for your best friend.',tagline:'Explore everyday care and supplies for pets.',accent:'#6b533c'}
};
export type Sector=keyof typeof industries;
export type PlatformSettings={version:number;mode:'multi'|'single'|'selected';industry:Sector;selectedSectors?:Sector[];brandName:string;headline:string;tagline:string;accent:string;enabledCategories:string[];shoppingModes:string[];theme?:ThemeSettings;promotions?:PromotionSettings;campaigns?:Campaign[];categoryImages?:Record<string,string>;clips?:ProductClip[];heroImages?:Partial<Record<Sector|'multi',string>>};
export const defaultPlatform:PlatformSettings={version:0,mode:'multi',industry:'grocery',brandName:'SwiftBasket',headline:'Fresh essentials. More possibilities.',tagline:'Explore groceries, fashion, electronics and beauty in one basket.',accent:'#18664b',enabledCategories:categories.slice(0,12),shoppingModes:['quick','shop']};
export const sectorKeys=Object.keys(industries) as Sector[];
export function sectorCategories(sectors:Sector[]){return [...new Set(sectors.flatMap(s=>industries[s].categories))]}
export function activeSectors(s:PlatformSettings):Sector[]{
 if(s.mode==='single')return [s.industry];
 if(s.mode==='selected')return (s.selectedSectors||[]).filter(k=>industries[k].categories.some(c=>s.enabledCategories.includes(c)));
 return sectorKeys.filter(k=>industries[k].categories.some(c=>s.enabledCategories.includes(c)));
}
/** Active groups share categories without duplicating catalogue rows. */
export function sectorGroups(s:PlatformSettings){return activeSectors(s).map(key=>({key,label:industries[key].label,categories:industries[key].categories.filter(c=>s.enabledCategories.includes(c))})).filter(g=>g.categories.length)}
export function fairCategories(s:PlatformSettings,limit:number){const groups=sectorGroups(s),out:string[]=[];for(let i=0;i<Math.max(0,...groups.map(g=>g.categories.length));i++)for(const g of groups){const c=g.categories[i];if(c&&!out.includes(c))out.push(c)}return [...new Set([...out,...s.enabledCategories])].slice(0,limit)}
export function scopedDefaults(sectors:Sector[],chosen?:string[]):Partial<PlatformSettings>{
 const selectedSectors=[...new Set(sectors)],allowed=sectorCategories(selectedSectors),enabledCategories=chosen?chosen.filter(c=>allowed.includes(c)):selectedSectors.length===1&&selectedSectors[0]==='books'?['Books']:allowed;
 const active=selectedSectors.filter(k=>industries[k].categories.some(c=>enabledCategories.includes(c)));
 const primary=active[0]||selectedSectors[0]||'grocery';
 const names=enabledCategories.length<=3?enabledCategories.join(' & '):active.map(k=>industries[k].label).join(' · ');
 const onlyBoxes=enabledCategories.length===1&&enabledCategories[0]==='Corrugated boxes';
 const quick=active.includes('grocery')||enabledCategories.includes('Books'),shop=active.some(k=>k!=='grocery');
 return {mode:'selected',industry:primary,selectedSectors,enabledCategories,shoppingModes:[...(quick?['quick']:[]),...(shop?['shop']:[])],accent:industries[primary].accent,headline:onlyBoxes?'Corrugated boxes for your business.':active.length===1?industries[primary].headline:('Shop '+names).slice(0,100),tagline:onlyBoxes?'Compare box dimensions, ply, pack counts and current stock.':active.length===1?industries[primary].tagline:('Explore '+names+'.').slice(0,180)};
}
/** Preserve edited branding while updating automatic sector-generated copy. */
export function reviseSectorScope(s:PlatformSettings,sectors:Sector[],chosen?:string[]):Partial<PlatformSettings>{
 const next=scopedDefaults(sectors,chosen),previous=scopedDefaults(s.selectedSectors||activeSectors(s),s.enabledCategories);
 const oldAutoModes=previous.shoppingModes||[],newAutoModes=next.shoppingModes||[];
 const customModes=s.shoppingModes.some(m=>!oldAutoModes.includes(m))||oldAutoModes.some(m=>!s.shoppingModes.includes(m));
 return {...next,headline:s.headline===previous.headline?next.headline:s.headline,tagline:s.tagline===previous.tagline?next.tagline:s.tagline,accent:s.accent,shoppingModes:customModes&&newAutoModes.length?[...new Set([...s.shoppingModes.filter(m=>newAutoModes.includes(m)),...newAutoModes.filter(m=>!oldAutoModes.includes(m))])]:newAutoModes};
}
export type ScopeCount={category:string;mode:string;sample:number;status:string;shop_status:string;count:number};
export function scopeImpact(current:PlatformSettings,draft:PlatformSettings,rows:ScopeCount[]){let currentPublished=0,nextPublished=0,hidden=0,restored=0;for(const row of rows){if(Number(row.sample)!==0||row.status!=='approved'||row.shop_status!=='approved')continue;const n=Number(row.count),a=productEnabled(current,row),b=productEnabled(draft,row);if(a)currentPublished+=n;if(b)nextPublished+=n;if(a&&!b)hidden+=n;if(!a&&b)restored+=n}return {currentPublished,nextPublished,hidden,restored}}
export function validatePlatform(b:any):PlatformSettings{
 if(!['multi','single','selected'].includes(b.mode)||!Object.hasOwn(industries,b.industry))throw new ApiError(400,'Choose a supported platform mode and industry.');
 if(!Array.isArray(b.enabledCategories)||!b.enabledCategories.length||b.enabledCategories.some((c:unknown)=>typeof c!=='string'||!categories.includes(c)))throw new ApiError(400,'Enable at least one supported category.');
 const enabledCategories=[...new Set<string>(b.enabledCategories)];const industry=b.industry as keyof typeof industries;
 if(b.mode==='single'&&enabledCategories.some(c=>!(industries[industry].categories as string[]).includes(c)))throw new ApiError(400,'Single-industry mode can only enable categories from the selected industry.');
 let selectedSectors:Sector[]|undefined;
 if(b.mode==='selected'){
  if(!Array.isArray(b.selectedSectors)||!b.selectedSectors.length||b.selectedSectors.some((s:unknown)=>typeof s!=='string'||!Object.hasOwn(industries,s)))throw new ApiError(400,'Select at least one supported sector.');
  selectedSectors=[...new Set<Sector>(b.selectedSectors)];
  const allowed=sectorCategories(selectedSectors);
  if(enabledCategories.some(c=>!allowed.includes(c)))throw new ApiError(400,'Categories must belong to a selected sector.');
  if(!selectedSectors.includes(industry))throw new ApiError(400,'Primary industry must belong to selected sectors.');
 }
 if(!Array.isArray(b.shoppingModes)||!b.shoppingModes.length||b.shoppingModes.some((m:unknown)=>!['quick','shop'].includes(String(m))))throw new ApiError(400,'Enable quick essentials, marketplace, or both.');
 if(typeof b.accent!=='string'||!/^#[0-9a-fA-F]{6}$/.test(b.accent))throw new ApiError(400,'Choose a six-digit hex brand colour.');
 const heroImages:Partial<Record<Sector|'multi',string>>={};if(b.heroImages!==undefined){if(!b.heroImages||typeof b.heroImages!=='object'||Array.isArray(b.heroImages))throw new ApiError(400,'Invalid hero image settings.');for(const [key,value] of Object.entries(b.heroImages)){if(key!=='multi'&&!Object.hasOwn(industries,key))throw new ApiError(400,'Invalid hero image sector.');if(value)heroImages[key as Sector|'multi']=mediaUrl(value)}}
 let theme:ThemeSettings=defaultTheme;if(b.theme!==undefined){if(!b.theme||!['manual','weekly'].includes(b.theme.mode)||!Array.isArray(b.theme.colors)||b.theme.colors.length<2||b.theme.colors.length>8||!b.theme.colors.every(hexColor))throw new ApiError(400,'Choose manual or weekly theme with 2–8 valid colours.');const colors=[...new Set<string>(b.theme.colors.map((c:string)=>c.toLowerCase()))];if(colors.length<2)throw new ApiError(400,'Choose at least two different colours.');if(b.theme.style!==undefined&&!themeStyles.includes(b.theme.style))throw new ApiError(400,'Choose a supported store layout.');theme={mode:b.theme.mode,colors,...(b.theme.style!==undefined?{style:b.theme.style}:{})}}
 return {heroImages,theme,promotions:validatePromotions(b.promotions),categoryImages:categoryImages(b.categoryImages),clips:validateClips(b.clips),campaigns:validateCampaigns(b.campaigns),version:integer(b.version,'Settings version',0,100000000),mode:b.mode,industry,...(selectedSectors?{selectedSectors}:{}),brandName:text(b.brandName,'Brand name',2,60),headline:text(b.headline,'Headline',3,100),tagline:text(b.tagline,'Tagline',3,180),accent:b.accent,enabledCategories,shoppingModes:[...new Set<string>(b.shoppingModes)]};
}
export async function readPlatform(db:DatabaseBinding):Promise<PlatformSettings>{const row=await db.prepare("SELECT value,version FROM platform_settings WHERE id='storefront'").first() as any;if(!row)return {...defaultPlatform};return {...validatePlatform({...JSON.parse(row.value),version:Number(row.version)})}}
export const productEnabled=(settings:PlatformSettings,p:{category:string;mode:string})=>settings.enabledCategories.includes(p.category)&&settings.shoppingModes.includes(p.mode);
export function assertProductEnabled(settings:PlatformSettings,p:{category:string;mode:string}){if(!productEnabled(settings,p))throw new ApiError(409,'This category or shopping service is disabled by the store. Remove inactive items from your basket or choose an enabled category.');}
