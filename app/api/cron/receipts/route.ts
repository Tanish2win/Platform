import {sendReceipts} from "@/lib/payments/email";
export const maxDuration=60;
export async function GET(req:Request){if(!process.env.CRON_SECRET||req.headers.get("authorization")!=="Bearer "+process.env.CRON_SECRET)return Response.json({error:"Unauthorized"},{status:401});try{return Response.json(await sendReceipts())}catch{return Response.json({error:"Receipt delivery failed"},{status:503})}}
