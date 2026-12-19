import "server-only";
import {createAdminClient} from "@/lib/supabase/admin";
export async function sendReceipts(){
 const api=process.env.RESEND_API_KEY,from=process.env.EMAIL_FROM;
 if(!api||!from)return {skipped:"Email not configured"};
 const db=createAdminClient();
 const {data:orders,error}=await db.from("orders").select("id,user_id,order_number,total_paise").not("paid_at","is",null).is("receipt_email_sent_at",null).order("paid_at").limit(5);
 if(error)throw Error("Receipt lookup failed");
 let sent=0;
 for(const o of orders||[]){
  const {data:{user}}=await db.auth.admin.getUserById(o.user_id);if(!user?.email)continue;
  const r=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:"Bearer "+api,"Content-Type":"application/json","Idempotency-Key":"studybelike-receipt-"+o.id},body:JSON.stringify({from,to:[user.email],subject:"Studybelike receipt "+o.order_number,text:`Thank you for your order ${o.order_number}. Amount: INR ${(o.total_paise/100).toFixed(2)}. View the latest payment status and receipt in your account: ${process.env.NEXT_PUBLIC_SITE_URL}/dashboard/orders/${o.id}. This is not a tax invoice.`}),signal:AbortSignal.timeout(8000)});
  if(r.ok){const {error:mark}=await db.from("orders").update({receipt_email_sent_at:new Date().toISOString()}).eq("id",o.id);if(!mark)sent++}
 }
 return {sent};
}
