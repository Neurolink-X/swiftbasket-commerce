/** Weekly rotation is derived from India-local Monday, never a background write or new deployment. */
export const palettes=[{name:'Emerald',color:'#18664b'},{name:'Sapphire',color:'#244eb0'},{name:'Sunset',color:'#b54708'},{name:'Plum',color:'#75409b'},{name:'Rose',color:'#a62d57'},{name:'Ocean',color:'#086b83'},{name:'Graphite',color:'#374151'},{name:'Marigold',color:'#93610b'}] as const;
export const themeStyles=['auto','minimal','editorial','market','showcase','trade'] as const;
export type ThemeStyle=typeof themeStyles[number];
export type ThemeSettings={mode:'manual'|'weekly';colors:string[];style?:ThemeStyle};
export const hexColor=(v:unknown):v is string=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v);
export const defaultTheme:ThemeSettings={mode:'manual',colors:palettes.map(p=>p.color),style:'auto'};
export function currentTheme(s:{accent:string;theme?:ThemeSettings},at=Date.now()){
 const colors=s.theme?.colors||[],weekly=s.theme?.mode==='weekly'&&colors.length>=2;
 const week=Math.floor((at+19800000-4*86400000)/(7*86400000));
 return weekly?colors[((week%colors.length)+colors.length)%colors.length]:s.accent;
}
export function actionAccent(hex:string){
 const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const luminance=(rgb:number[])=>rgb.reduce((sum,x,i)=>{const s=x/255;return sum+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4)},0);
 while(luminance(channels)>(1.05/4.5-.05))for(let i=0;i<3;i++)channels[i]=Math.floor(channels[i]*.9);
 return '#'+channels.map(x=>x.toString(16).padStart(2,'0')).join('');
}
export function themeCss(s:{accent:string;theme?:ThemeSettings}){const color=currentTheme(s);return ':root{--brand-accent:'+actionAccent(color)+';--store-tint:'+color+';--green:'+actionAccent(color)+'}'}
