import type {MetadataRoute} from "next";
import {sitePolicy,siteUrl} from "@/lib/site";
import {apiFetch} from "@/lib/server-api";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 if(!await sitePolicy())return [];
 const routes:MetadataRoute.Sitemap=["/","/bat-dong-san","/du-an","/tin-tuc","/moi-gioi","/gioi-thieu","/lien-he","/chinh-sach-bao-mat"].map(path=>({url:siteUrl(path).href}));
 for(const [resource,prefix] of [["properties","bat-dong-san"],["projects","du-an"],["articles","tin-tuc"]]){
  for(let page=1;page<=50;page++){
   const r=await apiFetch("/api/"+resource+"?limit=100&page="+page);if(!r.ok)throw Error("Không thể lập sitemap đầy đủ.");
   const {items,total}=await r.json() as {items:Array<{slug:string;updatedAt?:string}>,total:number};
   for(const item of items)routes.push({url:siteUrl("/"+prefix+"/"+encodeURIComponent(item.slug)).href,...(item.updatedAt?{lastModified:item.updatedAt}:{})});
   if(!items.length||page*100>=total)break;
  }
 }
 return routes;
}
