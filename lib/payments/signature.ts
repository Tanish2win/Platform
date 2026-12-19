import {createHmac,timingSafeEqual} from "node:crypto";
export function signature(data:string,sig:string,secret:string){if(!secret||!/^([a-f0-9]{64})$/i.test(sig))return false;return timingSafeEqual(Buffer.from(sig,"hex"),createHmac("sha256",secret).update(data).digest())}
