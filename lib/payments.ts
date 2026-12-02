import {ApiError} from './domain';
import {featurePolicy,upiRecipient} from './feature-policy';
export type PaymentMethod='sandbox'|'cod'|'manual_upi'|'gateway';
export type VerifiedGatewayPayment={providerId:string;orderId:string;amountPaise:number;currency:'INR'};
/** Preserved integration seam. A future gateway must validate signatures and server-side amount/currency/order mapping. */
export interface PaymentGateway {createIntent(order:{id:string;amountPaise:number;currency:'INR'}):Promise<{id:string;checkoutUrl:string}>;verifyWebhook(rawBody:string,signature:string):Promise<VerifiedGatewayPayment>}
export const disabledGateway:PaymentGateway={async createIntent(){throw new ApiError(503,'Payment gateway is disabled by the no-paid-services policy. Use manual UPI or cash on delivery.')},async verifyWebhook(){throw new ApiError(503,'Gateway webhooks are disabled. No payment has been accepted.')}};
export function paymentInstructions(order:{id:string;total:number;payment:string;payment_status:string;payment_due_at:string|null}){
 if(order.payment!=='manual_upi')return null;
 const params=new URLSearchParams({pa:upiRecipient.id,pn:upiRecipient.name,am:(order.total/100).toFixed(2),cu:'INR',tn:'SwiftBasket '+order.id,tr:order.id});
 return {method:'manual_upi',recipient:upiRecipient.name,upiId:upiRecipient.id,qrPath:upiRecipient.qrPath,amount:order.total,currency:'INR',upiUrl:'upi://pay?'+params.toString(),status:order.payment_status,dueAt:order.payment_due_at,automaticVerification:false};
}
export function paymentMethod(value:unknown):PaymentMethod{const method=value??'sandbox';if(!['sandbox','cod','manual_upi','gateway'].includes(String(method)))throw new ApiError(400,'Choose a supported payment method.');if(method==='gateway'&&!featurePolicy.paymentGateway)throw new ApiError(503,'Payment gateway is disabled. No paid integration is active.');return method as PaymentMethod}
export function paymentReference(value:unknown){if(typeof value!=='string'||!/^\d{12}$/.test(value.trim()))throw new ApiError(400,'Enter the 12-digit UPI transaction reference from your payment app.');return value.trim()}
