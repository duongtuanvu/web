import "server-only";
import {cache} from "react";import {notFound,permanentRedirect} from "next/navigation";
import {apiFetch} from "./server-api";
import {settingsDefault,type Property,type Project,type Article,type Agent,type Settings} from "./public-types";
export type PublicCollection={properties:Property;projects:Project;articles:Article;agents:Agent;pages:{id:string;slug:string;title:string;body:string}};
export class ApiError extends Error{constructor(public status:number){super("Không tải được dữ liệu ("+status+")")}}
export const getSettings=cache(async():Promise<Settings>=>{const r=await apiFetch("/api/settings");if(!r.ok)throw new ApiError(r.status);return {...settingsDefault,...await r.json()}});
export async function getList<K extends keyof PublicCollection>(name:K,params:Record<string,string|number|undefined>={}):Promise<{items:PublicCollection[K][];total:number}>{
const qs=new URLSearchParams;for(const [k,v] of Object.entries(params))if(v!==undefined&&v!=="")qs.set(k,String(v));const r=await apiFetch("/api/"+name+"?"+qs.toString());if(!r.ok)throw new ApiError(r.status);return r.json()}
export const getDetail=cache(async <K extends keyof PublicCollection>(name:K,slug:string):Promise<PublicCollection[K]|null>=>{const r=await apiFetch("/api/"+name+"/"+encodeURIComponent(slug));if(r.status===404)return null;if(r.status===308||r.status===301){const path=r.headers.get("location")?.split("/").pop();if(path&&/^[a-z0-9-]+$/.test(path)){const prefix={properties:"/bat-dong-san/",projects:"/du-an/",agents:"/moi-gioi/",articles:"/tin-tuc/",pages:"/"}[name];permanentRedirect(prefix+path)}}if(!r.ok)throw new ApiError(r.status);return r.json()});
export function pageParams(raw:Record<string,string|string[]|undefined>){return Object.fromEntries(Object.entries(raw).filter((x):x is [string,string]=>typeof x[1]==="string"))}


export async function requireModule(key:string){const s=await getSettings();if(s.modules?.[key]===false)notFound();return s}
