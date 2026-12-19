import { StemPage,SubjectLinks } from "@/components/stem-shell";
import { grades } from "@/lib/stem/catalog";
import {notFound} from "next/navigation";
export function generateStaticParams(){return grades.map(g=>({grade:String(g)}))}
export default async function Page({params}:{params:Promise<{grade:string}>}){const g=Number((await params).grade);if(!grades.includes(g))notFound();return <StemPage title={"Class "+g} description="Choose your subject. Check your board curriculum for exact chapter requirements."><SubjectLinks grade={g}/></StemPage>}
