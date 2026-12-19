import {apiUser} from "@/lib/payments/auth";
import {z} from "zod";
const Input=z.object({question:z.string().trim().min(3).max(1500),grade:z.enum(["9","10","11","12"])});
export async function POST(req:Request){
 const user=await apiUser(req,"tutor",6);if(!user)return Response.json({error:"Sign in and ensure rate limiting is configured."},{status:403});
 const key=process.env.OPENAI_API_KEY;if(!key)return Response.json({error:"AI tutor has not been configured."},{status:503});
 const parsed=Input.safeParse(await req.json().catch(()=>null));if(!parsed.success)return Response.json({error:"Enter a valid question."},{status:400});
 try{const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({model:process.env.OPENAI_MODEL||"gpt-4.1-mini",max_completion_tokens:900,messages:[{role:"system",content:"You are a patient, age-appropriate STEM tutor for school students. Explain concepts step by step with a simple example, ask a check question, be honest about uncertainty. Do not solicit personal information or give dangerous experiments or unsafe advice. Stay within educational STEM topics."},{role:"user",content:"Class "+parsed.data.grade+": "+parsed.data.question}]}),signal:AbortSignal.timeout(25000)});
 if(!r.ok)throw Error();const data=await r.json();return Response.json({answer:data.choices?.[0]?.message?.content||"No answer returned. Try again."});
 }catch{return Response.json({error:"Tutor is temporarily unavailable."},{status:503})}
}
