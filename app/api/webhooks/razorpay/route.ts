import {reconcile,signature} from "@/lib/payments/gateway";
import {createAdminClient} from "@/lib/supabase/admin";
export async function POST(req:Request){
 const raw=await req.text();
 if(raw.length>1000000||!signature(raw,req.headers.get("x-razorpay-signature")||"",process.env.RAZORPAY_WEBHOOK_SECRET||""))return Response.json({error:"Invalid signature"},{status:401});
 try{
 const body=JSON.parse(raw);const event=String(body.event||"");
 if(!["payment.captured","order.paid","refund.processed"].includes(event))return Response.json({ignored:true});
 const id=body.payload?.payment?.entity?.id||body.payload?.refund?.entity?.payment_id;
 if(typeof id!=="string")return Response.json({error:"Missing payment ID"},{status:400});
 const eventId=req.headers.get("x-razorpay-event-id");if(!eventId)return Response.json({error:"Missing event ID"},{status:400});
 const db=createAdminClient();const {data:old}=await db.from("payment_events").select("processed_at").eq("provider","razorpay").eq("provider_event_id",eventId).maybeSingle();
 if(old?.processed_at)return Response.json({ok:true});
 const {error}=await db.from("payment_events").upsert({provider:"razorpay",provider_event_id:eventId,event_type:event,payload:body},{onConflict:"provider,provider_event_id"});if(error)throw error;
 await reconcile(id);
 const {error:mark}=await db.from("payment_events").update({processed_at:new Date().toISOString()}).eq("provider","razorpay").eq("provider_event_id",eventId);if(mark)throw mark;
 return Response.json({ok:true});
 }catch{return Response.json({error:"Retry reconciliation"},{status:503})}
}
