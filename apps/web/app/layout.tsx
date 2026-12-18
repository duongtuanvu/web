import "./base.css";
import type {Metadata} from "next";
import type {ReactNode} from "react";
import {sitePolicy} from "@/lib/site";
export async function generateMetadata():Promise<Metadata>{return {
 metadataBase:new URL(process.env.SITE_ORIGIN || "http://localhost:3000"),
 title:{default:"LinhSumi Realty | Bất động sản",template:"%s | LinhSumi Realty"},
 description:"Khám phá nhà ở và dự án, so sánh bất động sản, đặt lịch tư vấn trực tiếp. Dữ liệu minh họa.",
 robots:(await sitePolicy())?{index:true,follow:true}:{index:false,follow:false},
 icons:{icon:"/brand-mark.svg"}
};}
export default function Layout({children}:{children:ReactNode}) {return <html lang="vi"><body>{children}</body></html>;}
