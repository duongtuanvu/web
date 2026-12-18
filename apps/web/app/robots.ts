import type {MetadataRoute} from "next";
import {sitePolicy,siteUrl} from "@/lib/site";
export const dynamic="force-dynamic";
export default async function robots():Promise<MetadataRoute.Robots>{
 const enabled=await sitePolicy();
 return enabled?{rules:{userAgent:"*",allow:"/",disallow:["/admin","/api/","/giao-dien","/yeu-thich","/da-xem","/so-sanh"]},sitemap:siteUrl("/sitemap.xml").href}:{rules:{userAgent:"*",disallow:"/"}};
}
