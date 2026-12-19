"use server";
import {adminContext} from "@/lib/auth/admin-context";
import {z} from "zod";
import {revalidatePath} from "next/cache";
export async function manageAccess(form:FormData){
 const {db}=await adminContext();
 const id=z.uuid().parse(String(form.get("id")||""));
 const type=String(form.get("type")),action=String(form.get("action"));
 if(!["grant","revoke"].includes(action)||form.get("confirm")!=="yes")throw Error("Confirmation required");
 if(type==="link"){
  const student=z.uuid().parse(String(form.get("student")||""));
  const {data:pr}=await db.from("roles").select("id").eq("name","parent").single();
  const {data:parent}=await db.from("user_roles").select("user_id").eq("user_id",id).eq("role_id",pr?.id).maybeSingle();
  if(!parent&&action==="grant")throw Error("Grant parent role first");
  const result=action==="grant"?await db.from("parent_links").upsert({parent_id:id,student_id:student}):await db.from("parent_links").delete().eq("parent_id",id).eq("student_id",student);
  if(result.error)throw Error("Unable to update link");
 }else{
  if(!["teacher","parent"].includes(type))throw Error("Invalid role");
  const {data:role}=await db.from("roles").select("id").eq("name",type).single();if(!role)throw Error("Role missing");
  const result=action==="grant"?await db.from("user_roles").upsert({user_id:id,role_id:role.id}):await db.from("user_roles").delete().eq("user_id",id).eq("role_id",role.id);
  if(result.error)throw Error("Unable to update role");
  if(type==="parent"&&action==="revoke")await db.from("parent_links").delete().eq("parent_id",id);
 }
 revalidatePath("/admin/integrations");
}
