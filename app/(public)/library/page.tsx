import {Suspense} from "react";
import {connection} from "next/server";
import {StemPage,ResourceCards,field,btn} from "@/components/stem-shell";
import {grades,subjects,sources,type Resource} from "@/lib/stem/catalog";
import {snapshot} from "@/lib/stem/sync";
async function Library({searchParams}:{searchParams:Promise<{grade?:string;subject?:string;q?:string}>}){
 await connection();const p=await searchParams;const snap=await snapshot<Resource[]>("library"); const all=snap?.payload||sources;
 const q=typeof p.q==="string"?p.q.toLowerCase().slice(0,100):"";
 const filtered=all.filter(r=>(!p.grade||r.grades.includes(Number(p.grade)))&&(!p.subject||r.subjects.includes(p.subject))&&(!q||(r.title+" "+r.publisher+" "+r.kind).toLowerCase().includes(q)));
 return <><form className="mb-6 grid gap-3 sm:grid-cols-4" action="/library"><select aria-label="Class" name="grade" defaultValue={p.grade||""} className={field}><option value="">All classes</option>{grades.map(g=><option key={g}>{g}</option>)}</select><select name="subject" aria-label="Subject" defaultValue={p.subject||""} className={field}><option value="">All subjects</option>{subjects.map(s=><option key={s.slug} value={s.slug}>{s.name}</option>)}</select><input name="q" aria-label="Search resources" defaultValue={q} className={field} placeholder="Search resources"/><button className={btn}>Filter</button></form><p className="mb-4 text-sm text-muted">{filtered.length} resources · {snap?"Last synced "+snap.updated_at.slice(0,10):"Curated publisher index"}</p>{filtered.length?<ResourceCards resources={filtered}/>:<p>No matching resources.</p>}</>
}
export default function Page({searchParams}:{searchParams:Promise<{grade?:string;subject?:string;q?:string}>}){return <StemPage title="Digital library" description="Free-to-access learning material from official publishers. Files remain on their original websites; check the applicable terms before redistributing."><Suspense fallback={<p>Loading resources…</p>}><Library searchParams={searchParams}/></Suspense></StemPage>}
