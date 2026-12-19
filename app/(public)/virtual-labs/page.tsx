import {StemPage,ResourceCards} from "@/components/stem-shell";
import {VirtualLab} from "@/components/virtual-lab";
import {sources} from "@/lib/stem/catalog";
export default function Page(){return <StemPage title="Virtual STEM labs" description="Change experimental parameters and observe scientific relationships in real time."><VirtualLab/><h2 className="mt-8 mb-4 text-xl font-bold">More experiments from trusted sources</h2><ResourceCards resources={sources.filter(r=>r.kind==="Experiments")}/></StemPage>}
