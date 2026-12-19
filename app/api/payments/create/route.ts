import {apiUser} from "@/lib/payments/auth";
import {razor} from "@/lib/payments/gateway";
import {createAdminClient} from "@/lib/supabase/admin";
import {PAYMENTS_ENABLED} from "@/lib/config";
import {z} from "zod";
const Input=z.object({slug:z.string().regex(/^[a-z0-9-]+$/).max(150),coupon:z.string().max(60).optional()});
export async function POST(req:Request){
 if(!PAYMENTS_ENABLED||!process.env.RAZORPAY_KEY_ID||!process.env.RAZORPAY_KEY_SECRET)return Response.json({error:"Payments are not enabled"},{status:503});
 const user=await apiUser(req,"checkout",5);if(!user)return Response.json({error:"Sign in or try later"},{status:403});
 const parsed=Input.safeParse(await req.json().catch(()=>null));if(!parsed.success)return Response.json({error:"Invalid checkout"},{status:400});
 try{
 const db=createAdminClient();const {data:o,error}=await db.rpc("sb_create_order",{p_user:user.id,p_slug:parsed.data.slug,p_code:parsed.data.coupon||""});
 if(error||!o)return Response.json({error:"Unable to create order. Check enrolment, course price or coupon."},{status:400});
 const {data:existing,error:readError}=await db.from("payments").select("id,provider_order_id").eq("order_id",o.id).maybeSingle();
 if(readError)throw readError;
 let providerOrder=existing?.provider_order_id;
 if(!providerOrder){
  if(existing)return Response.json({error:"Order is being created or needs administrator reconciliation."},{status:409});
  const {data:claim,error:claimError}=await db.from("payments").insert({order_id:o.id,provider:"razorpay",amount_paise:o.total_paise}).select("id").single();
  if(claimError||!claim)return Response.json({error:"Order creation already in progress. Try again."},{status:409});
  const gateway=await razor<{id:string;amount:number;currency:string}>("orders",{amount:o.total_paise,currency:"INR",receipt:o.order_number});
  if(gateway.amount!==o.total_paise||gateway.currency!=="INR")throw Error("Provider order mismatch");
  const {error:updateError}=await db.from("payments").update({provider_order_id:gateway.id}).eq("id",claim.id);if(updateError)throw updateError;
  providerOrder=gateway.id;
 }
 return Response.json({orderId:providerOrder,amount:o.total_paise,localId:o.id,key:process.env.RAZORPAY_KEY_ID,currency:"INR"},{headers:{"Cache-Control":"no-store"}});
 }catch(e){console.error("Checkout creation failed",e instanceof Error?e.message:"Database error");return Response.json({error:"Checkout unavailable. Contact support if the issue persists."},{status:503})}
}
