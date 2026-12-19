import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { sources, type Resource } from "./catalog";
type Item = {id:string; snippet:{title:string;description:string;publishedAt:string;thumbnails?:Record<string,{url:string}>};contentDetails?:{relatedPlaylists?:{uploads:string};videoId?:string};status?:{privacyStatus?:string;embeddable?:boolean}};
export type Video = {id:string;title:string;description:string;date:string;thumbnail:string;embeddable:boolean;isUpload:boolean};
export type Channel = {id:string;title:string;videos:Video[];playlists:{id:string;title:string;videos:string[]}[]};
async function list(path:string, params:Record<string,string>):Promise<Item[]> {
 const key=process.env.YOUTUBE_API_KEY; if(!key) throw Error("YouTube API key missing");
 let pageToken=""; const items:Item[]=[]; const seen=new Set<string>();
 do {
  const query=new URLSearchParams({...params,key,maxResults:"50",...(pageToken?{pageToken}:{})});
  const res=await fetch("https://www.googleapis.com/youtube/v3/"+path+"?"+query,{cache:"no-store",signal:AbortSignal.timeout(15000)});
  if(!res.ok) throw Error("YouTube API returned "+res.status);
  const body=await res.json(); items.push(...body.items); pageToken=body.nextPageToken||"";
  if(pageToken && seen.has(pageToken)) throw Error("Repeated YouTube page token");
  seen.add(pageToken);
 } while(pageToken);
 return items;
}
export async function syncYouTube() {
 const ref=process.env.YOUTUBE_CHANNEL_ID?.trim()||process.env.YOUTUBE_CHANNEL_HANDLE?.trim();
 if(!ref) throw Error("Configure channel ID or handle");
 const [ch]=await list("channels",{part:"snippet,contentDetails",...(ref.startsWith("UC")?{id:ref}:{forHandle:ref})});
 if(!ch?.contentDetails?.relatedPlaylists?.uploads) throw Error("Channel not found");
 const uploads=await list("playlistItems",{part:"contentDetails",playlistId:ch.contentDetails.relatedPlaylists.uploads});
 const uploadIds=new Set(uploads.map(x=>x.contentDetails?.videoId).filter((x):x is string=>!!x));
 const ids=new Set(uploadIds);
 const playlists:Channel["playlists"]=[];
 for(const p of await list("playlists",{part:"snippet,status",channelId:ch.id})) {
  if(p.status?.privacyStatus!=="public") continue;
  const members=await list("playlistItems",{part:"contentDetails",playlistId:p.id});
  const membersIds=members.map(m=>m.contentDetails?.videoId||"").filter(Boolean);
  membersIds.forEach(id=>ids.add(id));
  playlists.push({id:p.id,title:p.snippet.title,videos:membersIds});
 }
 const videos:Video[]=[];
 const allIds=[...ids];
 for(let i=0;i<allIds.length;i+=50) {
  const batch=await list("videos",{part:"snippet,status",id:allIds.slice(i,i+50).join(",")});
  for(const v of batch) if(v.status?.privacyStatus==="public" && /^[A-Za-z0-9_-]{11}$/.test(v.id))
   videos.push({id:v.id,title:v.snippet.title,description:v.snippet.description.slice(0,1000),date:v.snippet.publishedAt,thumbnail:v.snippet.thumbnails?.medium?.url||"",embeddable:!!v.status.embeddable,isUpload:uploadIds.has(v.id)});
 }
 const allowed=new Set(videos.map(v=>v.id));
 playlists.forEach(p=>{p.videos=p.videos.filter(id=>allowed.has(id))});
 const payload:Channel={id:ch.id,title:ch.snippet.title,videos:videos.sort((a,b)=>b.date.localeCompare(a.date)),playlists};
 await save("youtube",payload); return {videos:videos.length,playlists:playlists.length};
}
async function save(name:string,payload:unknown) {
 const {error}=await createAdminClient().from("stem_sync").upsert({name,payload,updated_at:new Date().toISOString()}); if(error) throw Error(error.message);
}
export async function snapshot<T>(name:string):Promise<{payload:T;updated_at:string}|null> {
 try {
 const {data}=await createPublicClient().from("stem_sync").select("payload,updated_at").eq("name",name).maybeSingle();
 return data as {payload:T;updated_at:string}|null;
 } catch {return null;}
}
// Curated official indexes; discover only direct PDF links with explicit class labels.
// Do not mirror files. No user-supplied URLs; redirects are rejected.
export async function syncLibrary() {
 const now=new Date(),year=now.getUTCFullYear()-(now.getUTCMonth()<3?1:0);
 const indexes=[...([year,year-1].flatMap(y=>["X","XII"].map(g=>`https://cbseacademic.nic.in/SQP_CLASS${g}_${y}-${String(y+1).slice(-2)}.html`))),`https://cbseacademic.nic.in/sqp_classx_${year}-${String(year+1).slice(-2)}.html`,`https://cbseacademic.nic.in/sqp_classxii_${year}-${String(year+1).slice(-2)}.html`,"https://cbseacademic.nic.in/"];
 const discovered:Resource[]=[]; const old=await snapshot<Resource[]>("library"); let fetched=0;
 for(const index of indexes) {
  try {
   const res=await fetch(index,{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(12000)});
   if(!res.ok) continue;
   const html=(await res.text()).slice(0,2000000); fetched++;
   for(const match of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
    const url=new URL(match[1],index); if(url.origin!=="https://cbseacademic.nic.in"||!url.pathname.toLowerCase().endsWith(".pdf")) continue;
    const linkLabel=match[2].replace(/<[^>]*>/g," ").replace(/&nbsp;|&amp;/g," ").replace(/\s+/g," ").trim().slice(0,160);
    const title=(linkLabel.length<10?url.pathname.split("/").pop()?.replace(/\.pdf$/i,"").replace(/[-_]/g," ")||linkLabel:linkLabel);
    const label=title+" "+url.pathname;
    const grade=/CLASSXII|CLASS[_ -]?12|class[_ -]?xii\b/i.test(index+" "+label)?12:/CLASSX(?!I)|CLASS[_ -]?10|class[_ -]?x\b/i.test(index+" "+label)?10:0;
    if(!grade||!title) continue;
    const subject=/math/i.test(label)?"mathematics":/physics/i.test(label)?"physics":/chemistry/i.test(label)?"chemistry":/biology/i.test(label)?"biology":/computer|informatics/i.test(label)?"computer-science":null;
    if(!subject && !/science/i.test(label)) continue;
    discovered.push({title:"Class "+grade+" · "+title,publisher:"CBSE",url:url.href,kind:"Sample papers",grades:[grade],subjects:subject?[subject]:["physics","chemistry","biology"],note:"Official publisher PDF; verify academic year and syllabus."});
   }
  }catch { /* keep previous snapshot if an index is unavailable */ }
 }
 if(!fetched) throw Error("Official indexes unavailable");
 const map=new Map([...sources,...(old?.payload||[]),...discovered].map(x=>[x.url,x]));
 await save("library",[...map.values()]);return {resources:map.size,discovered:discovered.length};
}
