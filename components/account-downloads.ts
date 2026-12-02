'use client';
export function saveAccountFile(filename:string,content:string,type='text/plain'){
 const url=URL.createObjectURL(new Blob([content],{type}));
 const link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export function downloadOrderSummary(order:any,brand:string){
 const money=(n:number)=>'INR '+(Number(n)/100).toFixed(2);
 const lines=[brand+' — Order summary','NOT A TAX INVOICE OR PROOF OF PAYMENT','Order: '+order.id,'Placed: '+order.created_at,'Recipient: '+order.recipient,'Delivery: '+order.address+', '+order.pin,'Payment method: '+order.payment,'Payment status: '+order.payment_status,'',...order.items.map((i:any)=>i.name+' | '+i.quantity+' x '+money(i.unit_price)+' = '+money(i.quantity*i.unit_price)),'','Subtotal: '+money(order.subtotal),'Delivery: '+money(order.delivery),'Discount: '+money(order.discount),'Order total: '+money(order.total),'','Fulfilments:',...order.fulfilments.map((f:any)=>f.shop_name+' | '+f.status),'','For tax invoices or payment disputes, contact the merchant through Help & support.'];
 saveAccountFile('order-'+String(order.id).replace(/[^A-Za-z0-9_-]/g,'')+'.txt',lines.join('\n'),'text/plain;charset=utf-8');
}
