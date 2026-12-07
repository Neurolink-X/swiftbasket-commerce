import {actionAccent,currentTheme} from './store-theme';
import type {PlatformSettings} from './platform';
/** Original SwiftBasket monogram: swift S ribbon and basket base. Font-independent. */
export const brandRibbon='M15 25h34l-4 28H19L15 25ZM38 32h-8c-3 0-5 2-5 4s2 4 5 4h4c3 0 5 2 5 4s-2 4-5 4h-9';
export const brandBasket='M24 25v-5a8 8 0 0 1 16 0v5';
export const brandColor=(s:PlatformSettings)=>actionAccent(currentTheme(s));
export function brandMark(s:PlatformSettings,inline=false){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"'+(inline?' class="swift-brand-mark" width="34" height="34" style="flex:none;margin-right:7px" aria-hidden="true" focusable="false"':'')+'><rect width="64" height="64" rx="16" fill="'+brandColor(s)+'"/><path d="'+brandRibbon+'" fill="none" stroke="white" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/><path d="'+brandBasket+'" fill="none" stroke="#d7f69b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
