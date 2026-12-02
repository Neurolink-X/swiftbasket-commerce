import {ApiError,integer,text} from './domain';
import {readSpecs} from './product-specifications';
/** Rate is an owner-entered rate for the actual purity, not a live feed. All monetary inputs are paise. */
export function metalQuote(p:{category:string;specifications:unknown},b:any){
 if(p.category!=='Jewellery')throw new ApiError(400,'Metal pricing is available only for Jewellery.');
 const specs=readSpecs(p.specifications);
 if(!specs.metal||!specs.purity)throw new ApiError(400,'Record the actual metal and purity first.');
 const grams=text(b.netWeight,'Net metal weight (grams)',1,20);
 if(!/^\d+(\.\d{1,3})?$/.test(grams))throw new ApiError(400,'Enter net metal weight with up to three decimal places.');
 const mg=Math.round(Number(grams)*1000);if(!Number.isSafeInteger(mg)||mg<1||mg>100000000)throw new ApiError(400,'Net weight is outside the allowed range.');
 if(specs.weight&&Number(specs.weight)>0&&Number(grams)>Number(specs.weight))throw new ApiError(400,'Net metal weight cannot exceed listed total weight.');
 const rate=integer(b.rate,'Rate per gram (paise)',1,100000000),making=integer(b.making??0,'Making charges',0,100000000),stones=integer(b.stones??0,'Stone charges',0,100000000),other=integer(b.other??0,'Other applicable charges',0,100000000),source=text(b.source,'Rate source',3,120),rateDate=text(b.rateDate,'Rate date',10,10);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(rateDate)||!Number.isFinite(Date.parse(rateDate+'T00:00:00Z'))||new Date(rateDate+'T00:00:00Z').toISOString().slice(0,10)!==rateDate||rateDate>new Date().toISOString().slice(0,10))throw new ApiError(400,'Choose a valid non-future rate date.');
 const metal=Math.round(mg*rate/1000),price=metal+making+stones+other;if(price<100||price>100000000)throw new ApiError(400,'Final selling price exceeds the supported range.');
 return {price,metal,making,stones,other,rate,grams,source,rateDate,metalName:specs.metal,purity:specs.purity};
}
