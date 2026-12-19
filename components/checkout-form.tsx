"use client";
import {useState} from "react";
import {useRouter} from "next/navigation";
import Script from "next/script";
import {btn,field} from "./stem-shell";
type Result={razorpay_order_id:string;razorpay_payment_id:string;razorpay_signature:string};
type Gateway= new (opts:{key:string;amount:number;currency:string;order_id:string;name:string;handler:(r:Result)=>void;modal:{ondismiss:()=>void}})=>{open:()=>void};
export function CheckoutForm({slug}:{slug:string}){
 const router=useRouter();
 const [coupon,C]=useState(""),[busy,B]=useState(false),[message,M]=useState(""),[ready,R]=useState(false);
 async function pay(){B(true);M("");try{
 const r=await fetch("/api/payments/create",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({slug,coupon})});const o=await r.json();if(!r.ok)throw Error(o.error);
 const Razorpay=(window as unknown as {Razorpay:Gateway}).Razorpay;if(!Razorpay)throw Error("Payment script unavailable");
 new Razorpay({key:o.key,amount:o.amount,currency:o.currency,order_id:o.orderId,name:"Studybelike",modal:{ondismiss:()=>B(false)},handler:async data=>{
 try{const v=await fetch("/api/payments/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const b=await v.json();if(v.ok)router.push("/dashboard/orders/"+b.id);else M(b.error)}catch{M("Confirmation pending. Check your orders before trying again.")}finally{B(false)}
 }}).open();
 }catch(e){M(e instanceof Error?e.message:"Checkout unavailable");B(false)}}
 return <div className="space-y-4"><Script src="https://checkout.razorpay.com/v1/checkout.js" onReady={()=>R(true)} onError={()=>M("Payment script unavailable")}/><label className="block">Coupon (optional)<input className={field} value={coupon} maxLength={60} onChange={e=>C(e.target.value)}/></label><p className="text-sm text-muted">Final verified price appears in Razorpay. An existing pending order keeps its original price and coupon.</p><button type="button" className={btn+" disabled:opacity-50"} disabled={!ready||busy} onClick={pay}>{busy?"Processing…":"Continue to secure checkout"}</button>{message&&<p role="status">{message}</p>}</div>
}
