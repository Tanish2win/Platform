import {Suspense} from "react";
import {requireUser} from "@/lib/auth/session";
import {createPublicClient} from "@/lib/supabase/public";
import {PAYMENTS_ENABLED} from "@/lib/config";
import {StemPage,panel} from "@/components/stem-shell";
import {CheckoutForm} from "@/components/checkout-form";
import {formatINR} from "@/lib/utils/format";
async function Checkout({params}:{params:Promise<{slug:string}>}){await requireUser();const {slug}=await params;const {data:c}=await createPublicClient().from("courses").select("title,effective_price_paise").eq("slug",slug).eq("status","published").maybeSingle();return <div className={panel+" max-w-lg"}>{!PAYMENTS_ENABLED?<p>Paid enrolment is not enabled.</p>:!c?<p>Course unavailable.</p>:<><h2 className="text-xl font-bold">{c.title}</h2><p className="my-4 text-2xl">{formatINR(c.effective_price_paise)}</p><CheckoutForm slug={slug}/></>}</div>}
export default function Page({params}:{params:Promise<{slug:string}>}){return <StemPage title="Secure checkout" description="Pay for your course via Razorpay. Access is granted after confirmed capture."><Suspense fallback={<p>Loading checkout…</p>}><Checkout params={params}/></Suspense></StemPage>}
