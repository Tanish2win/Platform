"use client";
import {useState,useEffect} from "react";
import {bank} from "@/lib/stem/questions";
import {panel,btn,field} from "./stem-shell";
export function PracticeTest(){
 const [grade,G]=useState(9),[started,S]=useState(false),[answers,A]=useState<Record<number,number>>({}),[deadline,D]=useState(0),[remaining,T]=useState(300),[done,F]=useState(false);
 const items=bank[grade],score=items.filter((q,i)=>answers[i]===q.answer).length;
 useEffect(()=>{if(!started||done)return;const timer=setInterval(()=>{const left=Math.max(0,Math.ceil((deadline-Date.now())/1000));T(left);if(!left)F(true)},250);return ()=>clearInterval(timer)},[started,done,deadline]);
 return <div className={panel+" max-w-3xl"}>{!started?<div className="space-y-4"><label>Choose class<select className={field} value={grade} onChange={e=>G(Number(e.target.value))}>{[9,10,11,12].map(g=><option key={g}>{g}</option>)}</select></label><p>5 original STEM questions · 5 minutes · one mark each</p><button className={btn} onClick={()=>{A({});F(false);T(300);D(Date.now()+300000);S(true)}}>Start test</button></div>:<><div className="mb-5 flex justify-between font-bold"><span>{done?"Score: "+score+"/"+items.length:"Class "+grade+" practice"}</span><span>{done?"Review":Math.floor(remaining/60)+":"+String(remaining%60).padStart(2,"0")}</span></div>{items.map((q,i)=><fieldset className="mb-4 border-b border-line pb-4" key={i}><legend className="font-semibold">{i+1}. {q.prompt}</legend>{q.options.map((o,j)=><label key={j} className="my-2 flex gap-2"><input type="radio" name={"q"+i} disabled={done} checked={answers[i]===j} onChange={()=>A(old=>({...old,[i]:j}))}/>{o}</label>)}{done&&<p className="mt-2 rounded bg-surface p-3 text-sm">Correct: {q.options[q.answer]}. {q.explanation}</p>}</fieldset>)}{done?<button className={btn} onClick={()=>S(false)}>Try another test</button>:<button className={btn} onClick={()=>F(true)}>Submit test</button>}</>}</div>
}
