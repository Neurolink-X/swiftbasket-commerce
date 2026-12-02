/** Planning estimates only; no carrier tariff or tax determination. */
export function boxEstimate(i:{length:number;width:number;height:number;quantity:number;blankAllowance:number;boardRate:number;waste:number;conversion:number;setup:number;margin:number;distance:number;rateKm:number;rateKg:number;actualKg:number;shipmentVolume:number;density:number;minimumFreight:number;gst:number}){
 if([i.length,i.width,i.height,i.quantity,i.blankAllowance,i.boardRate,i.waste,i.conversion,i.setup,i.margin,i.distance,i.rateKm,i.rateKg,i.actualKg,i.shipmentVolume,i.density,i.minimumFreight,i.gst].some(v=>!Number.isFinite(v)||v<0)||!Number.isSafeInteger(i.quantity)||i.quantity<1||i.quantity>100000||i.length<1||i.width<1||i.height<1||i.length>300||i.width>300||i.height>300||i.waste>100||i.margin>100||i.gst>100) return null;
 const blankArea=(2*(i.length+i.width)+i.blankAllowance)*(i.height+i.width)/10000;
 const material=blankArea*i.boardRate*(1+i.waste/100),cost=material+i.conversion+i.setup/i.quantity,price=cost*(1+i.margin/100),subtotal=price*i.quantity;
 const volumetricKg=i.shipmentVolume*i.density,chargeableKg=Math.max(i.actualKg,volumetricKg);
 const freight=Math.max(i.minimumFreight,i.distance*i.rateKm+chargeableKg*i.rateKg),tax=(subtotal+freight)*i.gst/100;
 return {blankArea,material,cost,price,subtotal,volumetricKg,chargeableKg,freight,tax,total:subtotal+freight+tax};
}
