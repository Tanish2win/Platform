import "server-only";
import {getUser,getProfile} from "@/lib/auth/session";
import {allow} from "@/lib/rate-limit";
export async function apiUser(req:Request,bucket:string,limit:number){
 const origin=req.headers.get("origin");
 if(origin!==new URL(req.url).origin)return null;
 const user=await getUser(),profile=await getProfile();
 if(!user||profile?.status!=="active")return null;
 if(!await allow(bucket,user.id,limit,60,true))return null;
 return user;
}
