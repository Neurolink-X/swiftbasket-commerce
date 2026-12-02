import {ApiError,categories,text,integer} from './domain';
import type {DatabaseBinding} from './database';
export const industries={
 grocery:{label:'Grocery & daily essentials',categories:['Groceries','Dairy & breakfast','Snacks & drinks'],headline:'Everyday essentials, all together.',tagline:'Groceries, breakfast and pantry favourites.',accent:'#18664b'},
 fashion:{label:'Clothing & fashion',categories:['Fashion'],headline:'Your wardrobe. Your style.',tagline:'Discover clothing and everyday fashion.',accent:'#7b3558'},
 electronics:{label:'Electronics & mobiles',categories:['Electronics','Mobiles & accessories','Appliances'],headline:'Upgrade your everyday.',tagline:'Electronics, mobile accessories and appliances.',accent:'#244eb0'},
 beauty:{label:'Beauty & personal care',categories:['Beauty'],headline:'Care for your everyday.',tagline:'Beauty and personal care, in one place.',accent:'#9a3f6c'},
 home:{label:'Home & living',categories:['Home & living'],headline:'Make room for better living.',tagline:'Find practical comforts for your home.',accent:'#79502b'},
 packaging:{label:'Corrugated boxes & packaging',categories:['Corrugated boxes','Packaging supplies','Disposable plates'],headline:'Packaging for your next delivery.',tagline:'Corrugated boxes, packaging supplies and disposable plates.',accent:'#79552e'}
};
export type PlatformSettings={version:number;mode:'multi'|'single';industry:keyof typeof industries;brandName:string;headline:string;tagline:string;accent:string;enabledCategories:string[];shoppingModes:string[]};
export const defaultPlatform:PlatformSettings={version:0,mode:'multi',industry:'grocery',brandName:'SwiftBasket',headline:'Fresh essentials. More possibilities.',tagline:'Explore groceries, fashion, electronics and beauty in one basket.',accent:'#18664b',enabledCategories:categories.filter(c=>!['Corrugated boxes','Packaging supplies','Disposable plates'].includes(c)),shoppingModes:['quick','shop']};
export function validatePlatform(b:any):PlatformSettings{
 if(!['multi','single'].includes(b.mode)||!Object.hasOwn(industries,b.industry))throw new ApiError(400,'Choose a supported platform mode and industry.');
 if(!Array.isArray(b.enabledCategories)||!b.enabledCategories.length||b.enabledCategories.some((c:unknown)=>typeof c!=='string'||!categories.includes(c)))throw new ApiError(400,'Enable at least one supported category.');
 const enabledCategories=[...new Set<string>(b.enabledCategories)];const industry=b.industry as keyof typeof industries;
 if(b.mode==='single'&&enabledCategories.some(c=>!(industries[industry].categories as string[]).includes(c)))throw new ApiError(400,'Single-industry mode can only enable categories from the selected industry.');
 if(!Array.isArray(b.shoppingModes)||!b.shoppingModes.length||b.shoppingModes.some((m:unknown)=>!['quick','shop'].includes(String(m))))throw new ApiError(400,'Enable quick essentials, marketplace, or both.');
 if(typeof b.accent!=='string'||!/^#[0-9a-fA-F]{6}$/.test(b.accent))throw new ApiError(400,'Choose a six-digit hex brand colour.');
 return {version:integer(b.version,'Settings version',0,100000000),mode:b.mode,industry,brandName:text(b.brandName,'Brand name',2,60),headline:text(b.headline,'Headline',3,100),tagline:text(b.tagline,'Tagline',3,180),accent:b.accent,enabledCategories,shoppingModes:[...new Set<string>(b.shoppingModes)]};
}
export async function readPlatform(db:DatabaseBinding):Promise<PlatformSettings>{const row=await db.prepare("SELECT value,version FROM platform_settings WHERE id='storefront'").first() as any;if(!row)return {...defaultPlatform};return {...validatePlatform({...JSON.parse(row.value),version:Number(row.version)})}}
export const productEnabled=(settings:PlatformSettings,p:{category:string;mode:string})=>settings.enabledCategories.includes(p.category)&&settings.shoppingModes.includes(p.mode);
export function assertProductEnabled(settings:PlatformSettings,p:{category:string;mode:string}){if(!productEnabled(settings,p))throw new ApiError(409,'This category or shopping service is disabled by the store. Remove inactive items from your basket or choose an enabled category.');}
