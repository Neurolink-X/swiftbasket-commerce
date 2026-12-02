import {ApiError} from './domain';
export type PromotionSettings={offers:boolean;discover:boolean;motion:boolean};
export const defaultPromotions:PromotionSettings={offers:true,discover:true,motion:true};
export function validatePromotions(v:unknown):PromotionSettings{if(v===undefined)return {...defaultPromotions};if(!v||typeof v!=='object'||Array.isArray(v))throw new ApiError(400,'Invalid homepage promotion settings.');const b=v as Record<string,unknown>;for(const k of ['offers','discover','motion'])if(typeof b[k]!=='boolean')throw new ApiError(400,'Choose enabled or disabled for each homepage option.');return {offers:b.offers as boolean,discover:b.discover as boolean,motion:b.motion as boolean}}
