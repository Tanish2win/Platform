import "server-only";
export {signature} from "./signature";
import {createAdminClient} from "@/lib/supabase/admin";
export async function razor<T>(path:string,body?:object):Promise<T>{
 const id=process.env.RAZORPAY_KEY_ID,secret=process.env.RAZORPAY_KEY_SECRET;if(!id||!secret)throw Error("Payment gateway not configured");
 const res=await fetch("https://api.razorpay.com/v1/"+path,{method:body?"POST":"GET",headers:{Authorization:"Basic "+Buffer.from(id+":"+secret).toString("base64"),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined,cache:"no-store",signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error("Gateway request failed ("+res.status+")");return res.json() as Promise<T>;
}
type Payment={id:string;order_id:string;amount:number;amount_refunded:number;currency:string;status:string;method:string;captured:boolean};
export async function reconcile(paymentId:string,expectedOrder?:string){
 if(!/^pay_[a-zA-Z0-9]+$/.test(paymentId))throw Error("Invalid payment ID");
 const p=await razor<Payment>("payments/"+paymentId);
 if(p.id!==paymentId||!p.order_id||p.currency!=="INR"||(expectedOrder&&p.order_id!==expectedOrder)||(!p.captured&&!["captured","refunded"].includes(p.status)))throw Error("Payment not captured or mismatched");
 const db=createAdminClient();
 const {data,error}=await db.rpc("sb_apply_payment",{p_order:p.order_id,p_payment:p.id,p_amount:p.amount,p_refunded:p.amount_refunded||0,p_method:p.method});
 if(error)throw Error(error.message);
 return data as string;
}
