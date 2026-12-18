import "server-only";
import {getCloudflareContext} from "@opennextjs/cloudflare";
type Service={fetch(req:Request):Promise<Response>};
/** Origin is trusted configuration only; caller supplies a same-origin API path. */
export async function apiFetch(path:string,init:RequestInit={}):Promise<Response>{
 if(!path.startsWith("/api/") || path.includes("\\")) throw Error("Đường dẫn API không hợp lệ.");
 let bound:Service|undefined;
 try{bound=(getCloudflareContext().env as unknown as {REALTY_API?:Service}).REALTY_API;}catch{/* Next standalone/dev outside workerd */}
 const origin=bound?"https://realty-api.internal":(process.env.REALTY_API_ORIGIN || "http://127.0.0.1:8787");
 const url=new URL(path,origin);
 if(url.origin!==new URL(origin).origin || !url.pathname.startsWith("/api/"))throw Error("Đường dẫn API không hợp lệ.");
 const opts={...init,cache:"no-store" as const, redirect:"manual" as const};
 return bound?bound.fetch(new Request(url,opts)):fetch(url,opts);
}
