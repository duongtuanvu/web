import assert from 'node:assert/strict';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {chromium} from 'playwright';
const origin=(process.env.REALTY_TEST_ORIGIN||'http://localhost:3000').replace(/\/$/,'');
const output=process.env.TEST_OUTPUT||'test-results';
mkdirSync(output,{recursive:true});
const launch={headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']};
if(process.env.CHROMIUM_PATH)launch.executablePath=process.env.CHROMIUM_PATH;
else if(existsSync('/usr/lib/chromium/chromium'))launch.executablePath='/usr/bin/chromium';
const browser=await chromium.launch(launch);
const ctx=await browser.newContext({locale:'vi-VN',timezoneId:'Asia/Ho_Chi_Minh'});
const page=await ctx.newPage();page.setDefaultTimeout(15000);
const problems=[],logs=[],tests=[];
page.on('pageerror',e=>problems.push({path:page.url(),error:e.message}));
page.on('console',m=>{if(m.type()==='error')logs.push({path:page.url(),error:m.text()})});
const routes=['/','/bat-dong-san','/du-an','/tin-tuc','/moi-gioi','/gioi-thieu','/lien-he','/chinh-sach-bao-mat','/yeu-thich','/so-sanh','/da-xem','/admin'];
async function test(name,cb){try{await cb();tests.push({name,ok:true});console.log('PASS',name);}catch(e){tests.push({name,ok:false,error:e.message});console.log('FAIL',name,e.message);}}
const api=async(path)=>{const r=await ctx.request.get(origin+'/api/'+path);assert.equal(r.status(),200,path);return r.json()};
async function visit(path){const r=await page.goto(origin+path,{waitUntil:'domcontentloaded',timeout:90000});assert.ok(r?.ok(),path+' '+r?.status());await page.locator('h1').first().waitFor({timeout:20000});assert.ok(!await page.getByRole('heading',{name:'Chưa tải được nội dung'}).isVisible(),path);return r;}
try{
 await test('public collections and request proxy',async()=>{for(const [key,min,prefix] of [['properties',1,'/bat-dong-san/'],['projects',1,'/du-an/'],['agents',5],['articles',1,'/tin-tuc/']]){const v=await api(key+'?limit=1');assert.ok(v.total>=min);assert.ok(v.items[0].slug);if(prefix)routes.push(prefix+v.items[0].slug);}});
 await test('demo has noindex + robots disallow',async()=>{const r=await ctx.request.get(origin+'/robots.txt');assert.equal(r.status(),200);assert.match(await r.text(),/Disallow: \/(?:\r?\n|$)/);await visit('/');assert.match(await page.locator('meta[name=robots]').getAttribute('content'),/noindex/);});
 for(const w of [375,390,768,1024,1440]){
  await page.setViewportSize({width:w,height:w>768?960:844});
  for(const path of (process.env.E2E_FULL==='1'||[375,1440].includes(w)?routes:['/','/bat-dong-san','/admin'])){
   await test(w+'px '+path,async()=>{await visit(path);await page.waitForTimeout(180);const dim=await page.evaluate(()=>({page:document.documentElement.scrollWidth,viewport:window.innerWidth}));assert.ok(dim.page<=dim.viewport+1,JSON.stringify(dim));if(['/','/bat-dong-san','/admin'].includes(path)&&[375,1440].includes(w))await page.screenshot({path:output+'/'+w+'-'+(path.replace(/[^a-z-]/g,'')||'home')+'.jpg',type:'jpeg',quality:82});});
  }
 }
 await test('public find: range, purpose and count coherent',async()=>{const page=await api('properties?purpose=rent&maxPrice=15000000&limit=100');assert.ok(page.total>0);for(const x of page.items){assert.equal(x.purpose,'rent');assert.ok(x.price<=15000000);}});
 await test('three independent home theme previews',async()=>{const layouts=new Set();for(const t of ['marketplace','project','luxury']){await visit('/giao-dien?theme='+t);layouts.add(await page.locator('h1').first().innerText()+'|'+await page.locator('body').innerText().then(x=>x.slice(0,460)));}assert.equal(layouts.size,3,'Phải có ba trải nghiệm khác nhau');});
 await test('admin private endpoint denied without login',async()=>{const r=await ctx.request.get(origin+'/api/admin/stats');assert.ok([401,403].includes(r.status()),String(r.status()));});
}finally{await browser.close();}
const report={at:new Date().toISOString(),origin,tests,pageErrors:problems,consoleErrors:logs};writeFileSync(output+'/smoke.json',JSON.stringify(report,null,2));console.log('SUMMARY',tests.filter(t=>t.ok).length+'/'+tests.length,'pageErrors',problems.length,'consoleErrors',logs.length);if(problems.length||tests.some(t=>!t.ok))process.exitCode=1;
