/** Browser-only public customer journeys. Uses a dedicated Chromium context, synthetic intake and deletes that local intake, no production host. */
import assert from "node:assert/strict";
import {chromium} from "playwright";
import {readFileSync,mkdirSync,writeFileSync} from "node:fs";
const origin=process.env.REALTY_TEST_ORIGIN||"http://localhost:3000",out=process.env.TEST_OUTPUT||"test-results";
assert.ok(["localhost","127.0.0.1"].includes(new URL(origin).hostname));
mkdirSync(out,{recursive:true});
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:["--no-sandbox","--disable-dev-shm-usage","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const ctx=await browser.newContext({viewport:{width:390,height:844},locale:"vi-VN"});
const p=await ctx.newPage();p.setDefaultTimeout(12000);let id;const tests=[],errors=[];
p.on("pageerror",e=>errors.push(e.message));const to=async(path)=>p.goto(origin+path,{waitUntil:"domcontentloaded",timeout:45000});
const check=async(name,fn)=>{try{await fn();tests.push({name,ok:true});console.log("PASS",name)}catch(e){tests.push({name,ok:false,error:e.message});console.log("FAIL",name,e.message)}};
try{
 await check("smart sentence → actual structured URL, chip edit/removal and clean mobile layout",async()=>{
  await to("/");await p.getByRole("textbox",{name:"Tìm nhà thông minh"}).fill("Thuê căn hộ dưới 15 triệu/tháng");await Promise.all([p.waitForURL("**/bat-dong-san?**"),p.locator(".rl-searchbtn").click()]);const qs=new URL(p.url()).searchParams;assert.equal(qs.get("purpose"),"rent");assert.equal(qs.get("type"),"apartment");assert.equal(qs.get("maxPrice"),"15000000");assert.equal(qs.get("maxPriceExclusive"),"true");
  await p.locator("button[title='Chỉnh Giá đến']").click();await p.locator("#filter-maxPrice").fill("17000000");await Promise.all([p.waitForURL(u=>u.searchParams.get("maxPrice")==="17000000"),p.getByRole("button",{name:"Áp dụng bộ lọc"}).click()]);
  await Promise.all([p.waitForURL(u=>!u.searchParams.has("maxPrice")),p.getByRole("button",{name:/^Bỏ Giá đến/}).click()]);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 });
 const items=(await(await ctx.request.get(origin+"/api/properties?limit=5")).json()).items;assert.equal(items.length,5);
 await check("album opens, navigates with arrows and closes with Escape",async()=>{
  await to("/bat-dong-san/"+items[0].slug);await p.getByRole("button",{name:"Mở album ảnh"}).click();const d=p.getByRole("dialog");await d.waitFor();const a=await d.locator("header span").innerText();assert.match(a,/1\//);if(await d.getByRole("button",{name:"Ảnh tiếp theo"}).count()){await d.press("ArrowRight");assert.match(await d.locator("header span").innerText(),/2\//)}await d.press("Escape");await d.waitFor({state:"hidden"});
 });
 await check("comparison hard limit 4, persists on reload, removes selected record",async()=>{
  for(const item of items){await to("/bat-dong-san/"+item.slug);await p.getByRole("button",{name:"So sánh",exact:true}).click()}
  await p.getByText("Đã đủ 4 tin. Bỏ một tin để thêm tin mới.").waitFor();
  await to("/so-sanh");await p.reload();assert.equal(await p.locator(".rl-comptable thead th img").count(),4);await p.locator("button[aria-label^='Bỏ ']").first().click();await p.waitForFunction(()=>document.querySelectorAll(".rl-comptable thead th img").length===3);
 });
 await check("viewing request → success and persisted appointment in local CRM",async()=>{
  await to("/bat-dong-san/"+items[0].slug);const f=p.locator(".rl-lead form");const when=new Date(Date.now()+7*24*3600*1000).toISOString().slice(0,16);await f.locator("[name=name]").fill("Khách test lịch hẹn");await f.locator("[name=phone]").fill("0900000999");await f.locator("[name=viewingAt]").fill(when);
  const [res]=await Promise.all([p.waitForResponse(r=>r.url().endsWith("/api/leads")&&r.request().method()==="POST"),f.getByRole("button",{name:"Gửi lịch hẹn"}).click()]);assert.equal(res.status(),201);id=(await res.json()).id;await p.getByText("Lịch xem đang chờ chuyên viên xác nhận.").waitFor();
  const auth=JSON.parse(readFileSync(new URL("../apps/api/.local-admin.json",import.meta.url),"utf8"));assert.ok((await ctx.request.post(origin+"/api/admin/login",{data:auth,headers:{Origin:origin}})).ok());const row=await(await ctx.request.get(origin+"/api/admin/leads/"+id)).json();assert.equal(row.kind,"viewing");assert.equal(row.propertyId,items[0].id);assert.ok(row.viewingAt);
 });
 await check("personal theme switch from actual selector; all layouts readable on mobile + desktop",async()=>{
  for(const width of [375,1440]){await p.setViewportSize({width,height:width===375?812:900});await to("/");for(const theme of ["marketplace","project","luxury"]){await Promise.all([p.waitForNavigation({waitUntil:"domcontentloaded"}),p.locator("#theme-choice").selectOption(theme)]);await p.locator(".hero-"+theme).waitFor();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.evaluate(()=>scrollTo({top:0,behavior:"instant"}));await p.screenshot({path:out+"/public-"+theme+"-"+width+".jpg",type:"jpeg",quality:85});}}
 });
}finally{
 if(id){const r=await ctx.request.delete(origin+"/api/admin/leads/"+id,{headers:{Origin:origin}});if(!r.ok())console.log("Local synthetic viewing cleanup status:",r.status())}
 await browser.close();writeFileSync(out+"/public-flows.json",JSON.stringify({tests,errors},null,2));if(errors.length||tests.some(x=>!x.ok))process.exitCode=1;
}
