import "server-only";
import {cache} from "react";
import {apiFetch} from "./server-api";
export function siteUrl(path="/") {
 const raw=process.env.SITE_ORIGIN || "http://localhost:3000";
 const base=new URL(raw);
 if(!["http:","https:"].includes(base.protocol))throw Error("SITE_ORIGIN phải là URL HTTP(S).");
 return new URL(path,base.origin);
}
export const sitePolicy=cache(async()=>{
 if(process.env.INDEX_PUBLIC!=="true")return false;
 try {const r=await apiFetch("/api/settings");if(!r.ok)return false;return (await r.json()).indexEnabled===true;}catch{return false;}
});
