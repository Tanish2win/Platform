"use server";
import {adminContext} from "@/lib/auth/admin-context";
import {razor,reconcile} from "@/lib/payments/gateway";
import {revalidatePath} from "next/cache";
export async function refund(form:FormData){
 const {db}=await adminContext();const id=String(form.get("payment")||"");
 const {data:p}=await db.from("payments").select("provider_payment_id,status,amount_paise,refunded_paise,order_id").eq("id",id).maybeSingle();
 if(!p?.provider_payment_id||!["captured","partially_refunded"].includes(p.status)||form.get("confirm")!=="yes")throw Error("Payment is not refundable");
 const remaining=p.amount_paise-p.refunded_paise;if(remaining<=0)throw Error("Already refunded");
 await razor("payments/"+p.provider_payment_id+"/refund",{amount:remaining});
 await reconcile(p.provider_payment_id);revalidatePath("/admin/orders/"+p.order_id);
}
