/** Creates and then removes ONE synthetic consultation in the local demo DB. */
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdirSync,writeFileSync} from 'node:fs';
import {chromium} from 'playwright';
const origin=process.env.REALTY_TEST_ORIGIN||'http://localhost:3000';
assert.ok(['localhost','127.0.0.1'].includes(new URL(origin).hostname),'Local demo only');
const out=process.env.TEST_OUTPUT||'test-results';mkdirSync(out,{recursive:true});
const pair=JSON.parse(readFileSync(new URL('../apps/api/.local-admin.json',import.meta.url),'utf8'));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:existsSync('/usr/lib/chromium/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await browser.newContext({locale:'vi-VN',viewport:{width:1440,height:950}});
const p=await ctx.newPage();p.setDefaultTimeout(14000);const name='Khách minh họa '+Date.now(),tests=[],pageErrors=[];let leadId='';
p.on('pageerror',e=>pageErrors.push(e.message));
const test=async(n,fn)=>{try{await fn();tests.push({name:n,ok:true});console.log('PASS',n);}catch(e){tests.push({name:n,ok:false,error:e.message});console.log('FAIL',n,e.message);}};
async function to(path){await p.goto(origin+path,{waitUntil:'domcontentloaded',timeout:60000});}
try{
 await test('detail → favorites / compare / history persist after reload',async()=>{
  const data=await (await ctx.request.get(origin+'/api/properties?limit=1')).json(),item=data.items[0];
  await to('/bat-dong-san/'+item.slug);
  await p.getByRole('button',{name:'Lưu tin',exact:true}).first().click();
  await p.getByRole('button',{name:'So sánh',exact:true}).first().click();
  for(const path of ['/yeu-thich','/so-sanh','/da-xem']){await to(path);await p.reload();await p.getByText(item.title,{exact:true}).first().waitFor();}
 });
 await test('submit synthetic public consultation',async()=>{
  await to('/lien-he');const form=p.locator('form').filter({has:p.locator('[name=phone]')}).first();
  await form.locator('[name=name]').fill(name);await form.locator('[name=phone]').fill('0900000999');
  const rsp=p.waitForResponse(r=>r.url().endsWith('/api/leads')&&r.request().method()==='POST');
  await form.getByRole('button',{name:'Gửi yêu cầu'}).click();const r=await rsp;assert.ok(r.ok(),String(r.status()));leadId=(await r.json()).id;assert.ok(leadId);
  await p.getByText('Đã nhận yêu cầu').first().waitFor();
 });
 await test('admin login JWT HttpOnly, reload authenticated',async()=>{
  await to('/admin');await p.getByLabel('Email đăng nhập').fill(pair.email);await p.locator('input[autocomplete=current-password]').fill(pair.password);
  const rsp=p.waitForResponse(r=>r.url().endsWith('/api/admin/login')&&r.request().method()==='POST');await p.getByRole('button',{name:'Đăng nhập'}).click();assert.ok((await rsp).ok());
  await p.reload();await p.getByRole('button',{name:'Đăng xuất'}).waitFor();assert.ok((await ctx.cookies()).some(c=>c.httpOnly));assert.equal((await ctx.request.get(origin+'/api/admin/stats')).status(),200);
 });
 await test('consultation appears in CRM table and Kanban',async()=>{
  assert.ok(leadId);await to('/admin/leads');await p.getByText(name,{exact:true}).first().waitFor();
  await p.getByRole('button',{name:'Kanban',exact:true}).click();await p.getByText(name,{exact:true}).first().waitFor();
  const r=await ctx.request.get(origin+'/api/admin/leads/'+encodeURIComponent(leadId));assert.equal(r.status(),200);assert.equal((await r.json()).name,name);
 });
 await test('admin menu / functional lists, no horizontal overflow across five widths',async()=>{
  for(const width of [375,390,768,1024,1440]){await p.setViewportSize({width,height:900});
   for(const sect of ['', '/properties','/projects','/leads','/articles','/pages','/agents','/staff','/settings']){await to('/admin'+sect);await p.locator('#admin-main h1').first().waitFor();const d=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);assert.ok(d<=1,width+' '+sect+' '+d);}
  }
 });
}finally{
 if(leadId){const r=await ctx.request.delete(origin+'/api/admin/leads/'+encodeURIComponent(leadId),{headers:{origin}});console.log('Synthetic lead cleanup',r.status());}
 await browser.close();
}
writeFileSync(out+'/journey.json',JSON.stringify({at:new Date().toISOString(),tests,pageErrors},null,2));if(pageErrors.length||tests.some(x=>!x.ok))process.exitCode=1;
