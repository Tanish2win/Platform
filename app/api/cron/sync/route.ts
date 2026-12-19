import { syncLibrary,syncYouTube } from "@/lib/stem/sync";
import { timingSafeEqual } from "node:crypto";
export const maxDuration=60;
export async function GET(req:Request) {
 const secret=process.env.CRON_SECRET;
 const expected=Buffer.from("Bearer "+secret), received=Buffer.from(req.headers.get("authorization")||"");
 if(!secret||expected.length!==received.length||!timingSafeEqual(expected,received)) return Response.json({error:"Unauthorized"},{status:401});
 const results=await Promise.allSettled([syncYouTube(),syncLibrary()]);
 return Response.json({results:results.map(r=>r.status==="fulfilled"?r.value:{error:"Sync failed; previous snapshot retained"})},{status:results.some(r=>r.status==="rejected")?503:200});
}
