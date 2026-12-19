import "server-only";
import {requireUser} from "@/lib/auth/session";
import {createAdminClient} from "@/lib/supabase/admin";
import {redirect} from "next/navigation";
export async function roleContext(role:"teacher"|"parent"){
 const {user}=await requireUser(),db=createAdminClient();
 const {data,error}=await db.from("user_roles").select("role:roles(name)").eq("user_id",user.id);
 const names=(data||[]).map(r=>(r.role as unknown as {name:string})?.name);
 if(error||(!names.includes(role)&&!names.includes("admin")))redirect("/dashboard");
 return {user,db};
}
export function safeMeeting(raw:string){try{const u=new URL(raw);return u.protocol==="https:"&&!u.username&&!u.password&&["meet.google.com","zoom.us","www.zoom.us","teams.microsoft.com","www.youtube.com","youtu.be"].some(h=>u.hostname===h|| (h==="zoom.us"&&u.hostname.endsWith(".zoom.us")))?u.href:null}catch{return null}}
