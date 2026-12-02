import {cache} from 'react';
import {storefrontSeoContext} from './seo-runtime';
export const requestPlatform=cache(async()=>(await storefrontSeoContext()).settings);
