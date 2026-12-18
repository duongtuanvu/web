import {getCloudflareContext} from "@opennextjs/cloudflare";
import {apiFetch} from "@/lib/server-api";
export const dynamic="force-dynamic";
const hop=new Set(["connection","keep-alive","proxy-authenticate","proxy-authorization","te","trailers","transfer-encoding","upgrade","host","content-length","x-forwarded-for","cf-connecting-ip","true-client-ip"]);
async function proxy(request:Request){
 const url=new URL(request.url);const h=new Headers();
 for(const [key,value] of request.headers)if(!hop.has(key.toLowerCase()))h.set(key,value);
 // Only the Cloudflare ingress runtime, not a local client, may supply the rate-limit IP.
 try {const cf=getCloudflareContext();if((cf.env as unknown as {REALTY_API?:unknown}).REALTY_API){const ip=request.headers.get("cf-connecting-ip");if(ip)h.set("cf-connecting-ip",ip);}}catch{/* native Next local */}
 try{
  const init:RequestInit&{duplex?:"half"}={method:request.method,headers:h,signal:request.signal};
  if(request.method!=="GET"&&request.method!=="HEAD"&&request.body){init.body=request.body;init.duplex="half";}
  const upstream=await apiFetch(url.pathname+url.search,init);
  // fetch has already decoded the upstream body; allow Next to select the response encoding.
  const headers=new Headers(upstream.headers);headers.delete("content-length");headers.delete("content-encoding");headers.delete("transfer-encoding");
  return new Response(upstream.body,{status:upstream.status,headers});
 }catch{return Response.json({error:"Dịch vụ tạm thời không khả dụng."},{status:503,headers:{"cache-control":"no-store"}});}
}
export {proxy as GET,proxy as HEAD,proxy as POST,proxy as PUT,proxy as PATCH,proxy as DELETE,proxy as OPTIONS};
