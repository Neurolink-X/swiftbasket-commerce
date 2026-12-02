import {actionAccent,currentTheme} from './store-theme';
import type {PlatformSettings} from './platform';
/** Original SwiftBasket monogram: swift S ribbon and basket base. Font-independent. */
export const brandRibbon='M44 19H30c-6 0-10 3-10 8s4 8 10 8h4c3 0 5 1 5 3s-2 4-5 4H19';
export const brandBasket='M15 46l3 7h28l5-12M45 12h7l-3 7';
export const brandColor=(s:PlatformSettings)=>actionAccent(currentTheme(s));
export function brandMark(s:PlatformSettings,inline=false){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"'+(inline?' class="swift-brand-mark" width="34" height="34" style="flex:none;margin-right:7px" aria-hidden="true" focusable="false"':'')+'><rect width="64" height="64" rx="16" fill="'+brandColor(s)+'"/><path d="'+brandRibbon+'" fill="none" stroke="white" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="'+brandBasket+'" fill="none" stroke="#d7f69b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
