import {apiUser} from "@/lib/payments/auth";
import {reconcile,signature} from "@/lib/payments/gateway";
import {createAdminClient} from "@/lib/supabase/admin";
import {z} from "zod";
const Input=z.object({razorpay_order_id:z.string().max(100),razorpay_payment_id:z.string().max(100),razorpay_signature:z.string().length(64)});
export async function POST(req:Request){
 const user=await apiUser(req,"verify",12);if(!user)return Response.json({error:"Unauthorized or rate limited"},{status:403});
 const p=Input.safeParse(await req.json().catch(()=>null));if(!p.success)return Response.json({error:"Bad request"},{status:400});
 const {razorpay_order_id:o,razorpay_payment_id:id,razorpay_signature:s}=p.data;
 if(!signature(o+"|"+id,s,process.env.RAZORPAY_KEY_SECRET||""))return Response.json({error:"Invalid signature"},{status:400});
 const db=createAdminClient();const {data:payment}=await db.from("payments").select("order_id").eq("provider_order_id",o).maybeSingle();
 if(!payment)return Response.json({error:"Unknown order"},{status:404});
 const {data:order}=await db.from("orders").select("id").eq("id",payment.order_id).eq("user_id",user.id).maybeSingle();if(!order)return Response.json({error:"Unknown order"},{status:404});
 try{return Response.json({id:await reconcile(id,o)})}catch{return Response.json({error:"Payment confirmation pending. Check your orders later; do not pay twice."},{status:409})}
}
