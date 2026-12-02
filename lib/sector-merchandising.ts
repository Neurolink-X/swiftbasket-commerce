import {sectorGroups,type PlatformSettings} from './platform';
import {bookGenres} from './book-catalogue';
type Tile={category:string;title:string;description:string;keyword?:string;genre?:string};
const tiles:Record<string,Tile[]>={
 books:bookGenres.slice(0,10).map(genre=>({category:'Books',title:genre,description:'Browse '+genre.toLowerCase()+' titles',genre})),
 fashion:[{category:'Fashion',title:'Everyday shirts',description:'Explore styles, fabric and fit',keyword:'shirt'},{category:'Fashion',title:'Denim & casualwear',description:'Browse denim and casual pieces',keyword:'denim'},{category:'Fashion',title:'Dresses',description:'Find silhouettes for your wardrobe',keyword:'dress'},{category:'Footwear',title:'Footwear',description:'Explore sizes and styles'},{category:'Bags & accessories',title:'Accessories',description:'Finish your look'}],
 packaging:[{category:'Corrugated boxes',title:'3-ply boxes',description:'Compare lighter packing options',keyword:'3 ply'},{category:'Corrugated boxes',title:'5-ply boxes',description:'Compare corrugated carton specifications',keyword:'5 ply'},{category:'Corrugated boxes',title:'7-ply boxes',description:'Explore heavy-duty specifications',keyword:'7 ply'},{category:'Packaging supplies',title:'Packing supplies',description:'Explore materials and pack sizes'},{category:'Disposable plates',title:'Disposable plates',description:'Compare diameter and pack count'}],
 jewellery:[{category:'Jewellery',title:'Rings',description:'Explore metal, purity and size',keyword:'ring'},{category:'Jewellery',title:'Earrings',description:'Browse styles and material',keyword:'earring'},{category:'Jewellery',title:'Necklaces',description:'Compare weight and specifications',keyword:'necklace'},{category:'Jewellery',title:'Bracelets',description:'Explore designs and fit',keyword:'bracelet'},{category:'Watches & accessories',title:'Watches & accessories',description:'Discover finishing touches'}],
 gifts:[{category:'Gifts',title:'Birthday gifts',description:'Explore thoughtful gifts',keyword:'birthday'},{category:'Gifts',title:'Anniversary gifts',description:'Find gifts for shared memories',keyword:'anniversary'},{category:'Personalised gifts',title:'Personalised keepsakes',description:'Check available customisation'},{category:'Flowers & occasions',title:'Flowers & occasions',description:'Browse occasion collections'}],
 grocery:[{category:'Groceries',title:'Fresh & pantry',description:'Browse daily essentials'},{category:'Dairy & breakfast',title:'Breakfast essentials',description:'Compare pack sizes'},{category:'Snacks & drinks',title:'Snacks & drinks',description:'Find your favourites'}]
};
export function merchandising(settings:PlatformSettings):Tile[]{
 if(settings.mode==='multi')return settings.enabledCategories.slice(0,6).map(c=>({category:c,title:c,description:'Explore available products'}));
 const groups=sectorGroups(settings).map(g=>{const choices=(tiles[g.key]||[]).filter(t=>g.categories.includes(t.category));for(const category of g.categories)if(!choices.some(t=>t.category===category))choices.push({category,title:category,description:'Explore available products'});return choices});
 const result:Tile[]=[],seen=new Set<string>();for(let i=0;i<Math.max(0,...groups.map(g=>g.length))&&result.length<12;i++)for(const group of groups){const t=group[i];if(!t||result.length>=12)continue;const k=t.category+'|'+(t.genre||t.keyword||t.title);if(!seen.has(k)){seen.add(k);result.push(t)}}
 return result;
}
export const purchaseGuidance:Record<string,string>={
 Books:'Compare author, ISBN, edition, language, binding and condition. Check exam year or syllabus when relevant.',
 Fashion:'Check measurements, size, colour and fabric before purchase. Ask the seller about exchange eligibility.',
 Footwear:'Check the size system and fit before ordering. Confirm exchange conditions.',
 Jewellery:'Check metal, purity, weight and seller-provided certification. Ask about applicable return conditions.',
 'Corrugated boxes':'Compare dimensions, ply, pack quantity and freight. Custom orders require a separate quotation.',
 'Packaging supplies':'Confirm material, dimensions, pack quantity and freight.',
 'Personalised gifts':'Confirm artwork, spelling, lead time and cancellation conditions with the seller before ordering.',
 Groceries:'Check net quantity, storage guidance and condition on delivery.'
};
