import {Suspense} from "react";
import {connection} from "next/server";
import {StemPage,panel} from "@/components/stem-shell";
import {snapshot,type Channel} from "@/lib/stem/sync";
import {YouTubeLibrary} from "@/components/youtube-library";
async function Content(){await connection();const snap=await snapshot<Channel>("youtube");return snap?<><p className="mb-4 text-sm text-muted">Last synchronised {snap.updated_at.slice(0,10)}</p><YouTubeLibrary channel={snap.payload}/></>:<div className={panel}><h2 className="font-bold">Channel not synchronised yet</h2><p className="mt-2 text-muted">Once the owner configures the channel and API key, public videos and playlists will appear here automatically.</p></div>}
export default function Page(){return <StemPage title="Video learning centre" description="Browse your Studybelike channel's public STEM lessons and playlists."><Suspense fallback={<p>Loading channel…</p>}><Content/></Suspense></StemPage>}
